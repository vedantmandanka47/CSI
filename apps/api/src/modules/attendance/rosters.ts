import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { CurrentUser, PermissionCode, effectiveAccess } from '@csi/shared';
import { Authenticated, NoStore, ReqUser } from '../../common/decorators/index.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { csv, excel } from '../../common/utils/spreadsheet.js';
import { AttendanceRules, person, denied } from './attendance-rules.js';
import { parseRoster } from './roster-file.js';

const field = z.enum(['name', 'email', 'enrollment', 'college', 'type', 'date', 'session']);
const fields = z
  .array(field)
  .min(1)
  .max(field.options.length)
  .refine((v) => new Set(v).size === v.length);
const revision = z.number().int().nonnegative();
const input = z.discriminatedUnion('action', [
  z.object({ action: z.literal('fields'), fields, revision }),
  z.object({
    action: z.literal('list'),
    name: z.string().max(200),
    data: z.string().max(2800000),
    digest: z.string().length(64).optional(),
    revision,
  }),
  z.object({
    action: z.literal('correct'),
    id: z.string().uuid(),
    reason: z.string().trim().min(3).max(500),
    accept: z.boolean(),
    verified: z.literal(true),
    version: z.string().datetime(),
  }),
  z.object({
    action: z.literal('resolve'),
    id: z.string().uuid(),
    reason: z.string().trim().min(3).max(500),
    accept: z.boolean(),
    verified: z.literal(true),
  }),
]);
type Tx = Prisma.TransactionClient;
async function access(tx: Tx, actor: string, eventId: string) {
  const p = await person(tx, actor);
  const policy = await currentPolicy(tx),
    permissions = effectiveAccess(p.roles, actor, policy);
  const president = p.roles.includes('president'),
    lead = p.rank === 3;
  const review = p.rank >= 2 && permissions.includes(PermissionCode.ATTENDANCE_TAKE);
  const team =
    !p.expired &&
    p.roleAssignments.some(
      (a) =>
        a.committee &&
        ['graphics', 'documentation'].includes(a.committee.code) &&
        !policy.hiddenCommittees.includes(a.committeeId!) &&
        ['core', 'committee', 'subcore'].includes(a.role.code),
    );
  const overrides = policy.rules.filter((rule) => rule.permission === PermissionCode.EXPORT_DATA);
  const enabled =
    overrides.find((rule) => rule.subject === actor)?.allow ??
    overrides
      .filter((rule) => p.roles.some((role) => role === rule.subject))
      .every((rule) => rule.allow);
  const download = president || ((lead || team) && enabled);
  const faculty = p.roles.includes('faculty');
  if (!lead && !review && !team && !faculty && !p.roles.includes('mentor')) denied();
  const event = await tx.event.findUnique({
    where: { id: eventId },
    include: { attendanceRoster: true },
  });
  if (!event) throw new NotFoundException();
  const roster = event.attendanceRoster,
    allowed = roster?.fields ?? ['name'];
  return {
    roster,
    rights: {
      correct: review && (policy.achievements?.corrections ?? true),
      president,
      review,
      faculty,
      download: download && policy.attendance?.exports !== false,
      allowed: download ? allowed : [],
      manage: lead && review && policy.attendance?.imports !== false,
      mode: event.checkIn,
      revision: roster?.revision ?? 0,
    },
  };
}
async function attendees(tx: Tx, eventId: string, status: string) {
  const rows = await tx.attendanceRecord.findMany({
    where: { eventId, status, listMismatch: status === 'flagged_conflict' ? true : undefined },
    include: { session: { select: { name: true } } },
    orderBy: { clientMarkedAt: 'asc' },
  });
  const ids = (type: string) => rows.filter((r) => r.subjectType === type).map((r) => r.subjectId);
  const members = await tx.user.findMany({
    where: { id: { in: ids('member') } },
    select: { id: true, name: true, email: true, enrollmentNo: true },
  });
  const guests = await tx.eventGuest.findMany({
    where: { id: { in: ids('guest') }, eventId },
    select: { id: true, name: true, email: true, college: true },
  });
  const people = new Map([...members, ...guests].map((p) => [p.id, p]));
  return rows.flatMap((r) => {
    const p = people.get(r.subjectId);
    if (!p) return [];
    return [
      {
        id: r.id,
        version: r.updatedAt.toISOString(),
        key: r.subjectType + r.subjectId,
        name: p.name,
        email: p.email,
        enrollment: 'enrollmentNo' in p ? (p.enrollmentNo ?? '') : '',
        college: 'college' in p ? p.college : '',
        type: r.subjectType,
        date: r.clientMarkedAt.toISOString(),
        session: r.session.name,
      },
    ];
  });
}
@NoStore()
@Authenticated()
@Controller('attendance/events/:id')
export class RostersController {
  constructor(
    private db: PrismaService,
    private rules: AttendanceRules,
  ) {}
  @Get() async list(@ReqUser() u: CurrentUser, @Param('id', ParseUUIDPipe) id: string) {
    const { rights: r, roster } = await access(this.db, u.id, id);
    const verified = await this.db.attendanceRecord.groupBy({
      by: ['subjectId', 'subjectType'],
      where: { eventId: id, status: 'verified' },
    });
    const preview = async (status: string) =>
      (await attendees(this.db, id, status)).map(({ id, name, session, date, type, version }) => ({
        version,
        status,
        id,
        name,
        session,
        date,
        type,
      }));
    return {
      rights: r,
      verified: verified.length,
      imported:
        r.manage && Array.isArray(roster?.identities) ? roster.identities.length : undefined,
      choices: r.president ? field.options : undefined,
      rejected: r.correct ? await preview('rejected') : [],
      pending: r.review ? await preview('flagged_conflict') : [],
      records: r.faculty || r.review ? await preview('verified') : [],
    };
  }
  @Post() async change(
    @ReqUser() u: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() raw: unknown,
  ) {
    const parsed = input.safeParse(raw);
    if (!parsed.success)
      throw new BadRequestException('Check the selected fields, file or verification details.');
    const data = parsed.data;
    if (data.action === 'list' && !(await access(this.db, u.id, id)).rights.manage) denied();
    const file = data.action === 'list' ? await parseRoster(id, data.name, data.data) : null;
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
      const { rights: r } = await access(tx, u.id, id);
      const audit = (action: string, meta: Prisma.InputJsonObject) =>
        tx.auditLog.create({
          data: { actorId: u.id, action, targetType: 'event', targetId: id, afterJson: meta },
        });
      if (data.action === 'resolve' || data.action === 'correct') {
        if (data.action === 'correct' && !r.correct) denied();
        if (!r.review) denied();
        const row = await tx.attendanceRecord.findFirst({
          where: {
            id: data.id,
            eventId: id,
            ...(data.action === 'resolve'
              ? { status: 'flagged_conflict', listMismatch: true }
              : {
                  status: data.accept ? 'rejected' : 'verified',
                  updatedAt: new Date(data.version),
                }),
          },
        });
        if (!row)
          throw new ConflictException('This mismatch was already reviewed or is unavailable.');
        await this.rules.authorize(
          tx,
          row.sessionId,
          u.id,
          row.subjectId,
          row.subjectType === 'guest',
          true,
        );
        const status = data.accept ? 'verified' : 'rejected';
        await tx.attendanceRecord.update({
          where: { id: row.id },
          data: { status, verifiedAt: new Date() },
        });
        if (data.accept) {
          if (row.subjectType === 'guest')
            await tx.eventGuest.update({
              where: { id: row.subjectId },
              data: { status: 'attended' },
            });
          else
            await tx.registration.updateMany({
              where: { eventId: id, userId: row.subjectId, status: 'registered' },
              data: { status: 'attended' },
            });
        } else if (
          data.action === 'correct' &&
          !(await tx.attendanceRecord.count({
            where: {
              eventId: id,
              subjectType: row.subjectType,
              subjectId: row.subjectId,
              status: 'verified',
            },
          }))
        ) {
          if (row.subjectType === 'guest')
            await tx.eventGuest.updateMany({
              where: { id: row.subjectId, status: 'attended' },
              data: { status: 'pass' },
            });
          else
            await tx.registration.updateMany({
              where: { eventId: id, userId: row.subjectId, status: 'attended' },
              data: { status: 'registered' },
            });
        }
        await audit(
          data.action === 'correct' ? 'ATTENDANCE_CORRECTED' : 'ATTENDANCE_MISMATCH_RESOLVED',
          { previous: row.status, record: row.id, status, reason: data.reason, verified: true },
        );
        return { status };
      }
      if (data.action === 'fields' ? !r.president : !r.manage) denied();
      if (await tx.event.count({where:{id,filesClosed:true}}))
        throw new ConflictException('Event records were closed during annual handover.');
      if (data.revision !== r.revision)
        throw new ConflictException('List settings changed. Refresh before saving.');
      if (data.action === 'list') {
        if (r.mode !== 'list') throw new BadRequestException('This event uses open check-in.');
        if (!data.digest) return { count: file!.count, sample: file!.sample, digest: file!.digest };
        if (data.digest !== file!.digest)
          throw new ConflictException('Preview the selected file again.');
      }
      const update =
        data.action === 'fields' ? { fields: data.fields } : { identities: file!.identities };
      await tx.attendanceRoster.upsert({
        where: { eventId: id },
        create: { eventId: id, ...update, revision: 1 },
        update: { ...update, revision: { increment: 1 } },
      });
      await audit(
        data.action === 'fields' ? 'ATTENDANCE_EXPORT_FIELDS' : 'ATTENDANCE_LIST_IMPORTED',
        data.action === 'fields' ? { fields: data.fields } : { count: file!.count },
      );
      return { ok: true };
    });
  }
  @Get('export/:format') async download(
    @ReqUser() u: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('format') format: string,
    @Query('fields') selected?: string,
  ) {
    const { rights: r } = await access(this.db, u.id, id);
    if (!r.download) denied();
    const requested = fields.safeParse(selected ? selected.split(',') : r.allowed);
    if (!requested.success || requested.data.some((f) => !r.allowed.includes(f))) denied();
    if (!['csv', 'xlsx'].includes(format)) throw new BadRequestException('Choose CSV or Excel.');
    const rows = await attendees(this.db, id, 'verified');
    const unique = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      const first = unique.get(row.key);
      if (!first) unique.set(row.key, row);
      else first.session += ', ' + row.session;
    }
    const out = [
      requested.data,
      ...Array.from(unique.values(), (row) => requested.data.map((f) => row[f])),
    ];
    await this.db.auditLog.create({
      data: {
        actorId: u.id,
        action: 'ATTENDANCE_EXPORTED',
        targetId: id,
        targetType: 'event',
        afterJson: { fields: requested.data, count: unique.size, format },
      },
    });
    return new StreamableFile(format === 'csv' ? csv(out) : excel(out, 'Attendance'), {
      type:
        format === 'csv'
          ? 'text/csv; charset=utf-8'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: 'attachment; filename="attendance-' + id + '.' + format + '"',
    });
  }
}
