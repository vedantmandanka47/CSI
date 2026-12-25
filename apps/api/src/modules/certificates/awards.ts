import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  ServiceUnavailableException,
  StreamableFile,
  Logger,
} from '@nestjs/common';
import { Prisma, Award } from '@prisma/client';
import { CurrentUser } from '@csi/shared';
import { Request } from 'express';
import { z } from 'zod';
import { Authenticated, Public, ReqUser, NoStore } from '../../common/decorators/index.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import { RateLimiterService } from '../../common/services/rate-limiter.service.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { EmailService } from '../../infra/email/email.service.js';
import { person } from '../attendance/attendance-rules.js';
import { artwork, fingerprint, signPdf, verifyPdf } from './pdf-signature.js';

type Tx = Prisma.TransactionClient;
const lock = (tx: Tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
function deny(): never {
  throw new ForbiddenException('This certificate action is unavailable for your appointment.');
}
function stale(): never {
  throw new ConflictException(
    'Certificate state changed or this step is unavailable. Refresh and check attendance.',
  );
}
async function access(tx: Tx, id: string) {
  const actor = await person(tx, id),
    policy = await currentPolicy(tx);
  if (actor.expired) deny();
  const president = actor.roles.includes('president'),
    lead = president || actor.roles.includes('vp');
  const design = actor.roleAssignments.filter(
    (a) => a.committee?.code === 'graphics' && !policy.hiddenCommittees.includes(a.committeeId!),
  );
  const now = new Date();
  const head =
    design.some((a) => a.role.code === 'core') ||
    (president &&
      !(await tx.roleAssignment.count({
        where: {
          committee: { code: 'graphics' },
          role: { code: 'core' },
          termStart: { lte: now },
          OR: [{ termEnd: null }, { termEnd: { gt: now } }],
          user: {
            status: 'active',
            applicant: false,
            OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
          },
        },
      })));
  const designer =
    president || head || design.some((a) => ['committee', 'subcore'].includes(a.role.code));
  if (!lead && !designer) deny();
  const settings = policy.certificates ?? { uploads: true, delivery: true, maxMB: 8 };
  return {
    president,
    lead,
    head,
    designer,
    ...settings,
    uploads:
      settings.uploads &&
      (president || design.some((a) => !policy.uploadsOff.includes(a.committeeId!))) &&
      designer,
  };
}
async function eligible(tx: Tx, row: Pick<Award, 'eventId' | 'subject' | 'guest'>) {
  return tx.attendanceRecord.count({
    where: {
      eventId: row.eventId,
      subjectId: row.subject,
      subjectType: row.guest ? 'guest' : 'member',
      status: 'verified',
    },
  });
}
async function processOne(db: PrismaService, mail: EmailService, id: string) {
  const row = await db.award.findUnique({ where: { id } });
  if (!row) return;
  if (row.stage === 'approved' && row.draft && (await eligible(db, row))) {
    const pdf = await signPdf(Buffer.from(row.draft)),
      digest = fingerprint(pdf);
    await db.$transaction(async (tx) => {
      await lock(tx);
      const fresh = await tx.award.findUnique({
        where: { id },
        include: { event: { select: { state: true } } },
      });
      if (
        !fresh ||
        fresh.version !== row.version ||
        fresh.stage !== 'approved' ||
        fresh.event.state === 'cancelled' ||
        !(await eligible(tx, row))
      )
        return;
      if (row.fingerprint)
        await tx.awardSeal.update({
          where: { fingerprint: row.fingerprint },
          data: { status: 'replaced' },
        });
      await tx.awardSeal.create({ data: { fingerprint: digest } });
      await tx.award.update({
        where: { id },
        data: {
          version: { increment: 1 },
          stage: 'issued',
          draft: null,
          pdf,
          fingerprint: digest,
          attempt: null,
          delivered: false,
        },
      });
    });
  }
  if ((await currentPolicy(db)).certificates?.delivery === false) return;
  const active = await db.award.findUnique({ where: { id } });
  if (
    !active?.pdf ||
    active.delivered ||
    !active.fingerprint ||
    fingerprint(Buffer.from(active.pdf)) !== active.fingerprint
  )
    return;
  const address = active.guest
    ? await db.eventGuest.findUnique({ where: { id: active.subject }, select: { email: true } })
    : await db.user.findUnique({ where: { id: active.subject }, select: { email: true } });
  if (!address) return;
  const claim = await db.award.updateMany({
    where: {
      id,
      fingerprint: active.fingerprint,
      delivered: false,
      OR: [{ attempt: null }, { attempt: { lt: new Date(Date.now() - 900000) } }],
    },
    data: { attempt: new Date() },
  });
  if (!claim.count) return;
  const sent = await mail
    .sendMail({
      to: address.email,
      subject: 'CSI GCET participation certificate',
      text: 'Your signed participation certificate is attached.',
      html: '<p>Your signed participation certificate is attached.</p>',
      certificate: Buffer.from(active.pdf),
    })
    .catch(() => false);
  await db.award.updateMany({
    where: { id, fingerprint: active.fingerprint },
    data: { delivered: sent, attempt: null },
  });
}
export async function processAwards(db: PrismaService, mail: EmailService, only?: string) {
  const items = await db.award.findMany({
    where: { id: only, OR: [{ stage: 'approved' }, { delivered: false, pdf: { not: null } }] },
    select: { id: true },
    orderBy: { id: 'asc' },
  });
  for (const item of items)
    try {
      await processOne(db, mail, item.id);
    } catch {
      Logger.warn('Signed certificate pending retry.');
    }
}
const version = z.number().int().nonnegative(),
  id = z.string().uuid();
const command = z.discriminatedUnion('action', [
  z.object({ action: z.literal('toggle'), enabled: z.boolean() }),
  z.object({ action: z.literal('start') }),
  z.object({ action: z.literal('upload'), id, version, file: z.string().max(11200000) }),
  z.object({ action: z.enum(['endorse', 'approve', 'retry']), id, version }),
  z.object({
    action: z.enum(['revoke', 'return']),
    id,
    version,
    reason: z.string().trim().min(3).max(500),
  }),
]);
function download(pdf: Uint8Array | null) {
  if (!pdf) throw new NotFoundException();
  return new StreamableFile(Buffer.from(pdf), {
    type: 'application/pdf',
    disposition: 'attachment; filename="CSI-certificate.pdf"',
  });
}
@NoStore()
@Controller('awards')
export class AwardsController {
  constructor(
    private db: PrismaService,
    private mail: EmailService,
    private limit: RateLimiterService,
  ) {}
  @Public() @Post('verify') async verify(@Req() req: Request, @Body() body: unknown) {
    await this.limit.assertLimit('award:' + req.ip, 20, 60000);
    const parsed = z.object({ file: z.string().max(14000000) }).safeParse(body);
    if (!parsed.success) throw new BadRequestException();
    const bytes = Buffer.from(parsed.data.file, 'base64');
    const seal = await this.db.awardSeal.findUnique({ where: { fingerprint: fingerprint(bytes) } });
    if (!seal) return { status: 'invalid' };
    try {
      return { status: (await verifyPdf(bytes)) ? seal.status : 'invalid' };
    } catch {
      throw new ServiceUnavailableException('Verification unavailable. Try again later.');
    }
  }
  @Authenticated() @Get('mine/:id') async mine(
    @ReqUser() u: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    if ((await person(this.db, u.id)).expired) deny();
    const row = await this.db.award.findFirst({ where: { id, subject: u.id, guest: false } });
    return download(row?.pdf ?? null);
  }
  @Authenticated() @Get('work/:id/:kind') async work(
    @ReqUser() u: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('kind') kind: string,
  ) {
    await access(this.db, u.id);
    const row = await this.db.award.findUnique({ where: { id } });
    return download((kind === 'draft' ? row?.draft : row?.pdf) ?? null);
  }
  @Authenticated() @Get() async list(@ReqUser() u: CurrentUser) {
    const rights = await access(this.db, u.id);
    const events = await this.db.event.findMany({
      where: { planId: { not: null } },
      orderBy: { startsAt: 'desc' },
      select: { id: true, title: true, startsAt: true, awardsEnabled: true, awardsStarted: true },
    });
    return { rights, events };
  }
  @Authenticated() @Get(':eventId') async tasks(
    @ReqUser() u: CurrentUser,
    @Param('eventId', ParseUUIDPipe) eventId: string,
  ) {
    await access(this.db, u.id);
    const rows = await this.db.award.findMany({
      where: { eventId },
      select: {
        id: true,
        subject: true,
        guest: true,
        version: true,
        stage: true,
        late: true,
        fingerprint: true,
        delivered: true,
      },
      orderBy: { id: 'asc' },
    });
    const verified = await this.db.attendanceRecord.groupBy({
      by: ['subjectId', 'subjectType'],
      where: { eventId, status: 'verified' },
    });
    const keys = new Set(verified.map((r) => r.subjectType + r.subjectId));
    const users = await this.db.user.findMany({
      where: { id: { in: rows.filter((r) => !r.guest).map((r) => r.subject) } },
      select: { id: true, name: true },
    });
    const guests = await this.db.eventGuest.findMany({
      where: { eventId, id: { in: rows.filter((r) => r.guest).map((r) => r.subject) } },
      select: { id: true, name: true },
    });
    const names = new Map([...users, ...guests].map((p) => [p.id, p.name]));
    return {
      eligible: keys.size,
      tasks: rows.map((r) => ({
        id: r.id,
        name: names.get(r.subject),
        eligible: keys.has((r.guest ? 'guest' : 'member') + r.subject),
        guest: r.guest,
        version: r.version,
        stage: r.stage,
        late: r.late,
        issued: !!r.fingerprint,
        delivered: r.delivered,
      })),
    };
  }
  @Authenticated() @Post(':eventId') async change(
    @ReqUser() u: CurrentUser,
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() raw: unknown,
  ) {
    const parsed = command.safeParse(raw);
    if (!parsed.success) throw new BadRequestException('Check the PDF, action and reason.');
    const data = parsed.data;
    const pending = await this.db.$transaction(async (tx) => {
      await lock(tx);
      const r = await access(tx, u.id);
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event?.planId) deny();
      const audit = (item?: string) =>
        tx.auditLog.create({
          data: {
            actorId: u.id,
            action: 'AWARD_' + data.action.toUpperCase(),
            targetType: 'event',
            targetId: eventId,
            afterJson: {
              ...('version' in data ? { version: data.version } : {}),
              ...(item ? { item } : {}),
              ...('reason' in data ? { reason: data.reason } : {}),
              ...('enabled' in data ? { enabled: data.enabled } : {}),
            },
          },
        });
      if (data.action === 'toggle' || data.action === 'start') {
        if (!r.president) deny();
        if (event.awardsStarted || event.state === 'cancelled') stale();
        if (data.action === 'toggle')
          await tx.event.update({ where: { id: eventId }, data: { awardsEnabled: data.enabled } });
        else {
          if (!event.awardsEnabled || event.state === 'draft') stale();
          const recipients = await tx.attendanceRecord.groupBy({
            by: ['subjectId', 'subjectType'],
            where: { eventId, status: 'verified' },
          });
          if (!recipients.length) stale();
          await tx.event.update({ where: { id: eventId }, data: { awardsStarted: true } });
          await tx.award.createMany({
            data: recipients.map((p) => ({
              eventId,
              subject: p.subjectId,
              guest: p.subjectType === 'guest',
            })),
          });
        }
        await audit();
        return;
      }
      const row = await tx.award.findFirst({ where: { id: data.id, eventId } });
      if (!row || row.version !== data.version) stale();
      const update: Prisma.AwardUpdateInput = { version: { increment: 1 } };
      if (data.action === 'revoke') {
        if (!r.head && !r.lead) deny();
        if (!row.fingerprint) stale();
        await tx.awardSeal.update({
          where: { fingerprint: row.fingerprint },
          data: { status: 'revoked' },
        });
        Object.assign(update, {
          stage: 'revoked',
          draft: null,
          pdf: null,
          fingerprint: null,
          delivered: false,
        });
      } else {
        if (event.state === 'cancelled' || !(await eligible(tx, row))) stale();
        switch (data.action) {
          case 'upload': {
            if (!r.uploads) deny();
            const draft = Buffer.from(data.file, 'base64');
            if (draft.length > r.maxMB * 1048576)
              throw new BadRequestException('PDF exceeds the configured size limit.');
            await artwork(draft);
            Object.assign(update, { stage: 'design', draft });
            break;
          }
          case 'endorse':
            if (!r.head) deny();
            if (row.stage !== 'design') stale();
            update.stage = 'leadership';
            break;
          case 'approve':
            if (!r.lead) deny();
            if (row.stage !== 'leadership') stale();
            update.stage = 'approved';
            break;
          case 'return':
            if (!((row.stage === 'design' && r.head) || (row.stage === 'leadership' && r.lead)))
              deny();
            Object.assign(update, { stage: row.pdf ? 'issued' : 'waiting', draft: null });
            break;
          case 'retry':
            if (!r.head && !r.lead) deny();
            if (row.stage !== 'approved' && (!row.pdf || row.delivered)) stale();
            break;
        }
      }
      if (data.action !== 'retry') await tx.award.update({ where: { id: row.id }, data: update });
      await audit(row.id);
      return data.action === 'approve' || data.action === 'retry' ? row.id : undefined;
    });
    if (pending) await processAwards(this.db, this.mail, pending);
    return { saved: true };
  }
}
