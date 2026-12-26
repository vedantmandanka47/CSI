import { defaults, pictures, poster, streamFile } from './documents.js';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Prisma, WorkVersion } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { CurrentUser, PermissionCode, effectiveAccess, RoleCode } from '@csi/shared';
import { Authenticated, NoStore, ReqUser } from '../../common/decorators/index.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { WorkspaceAssetStorageService } from './workspace-asset-storage.service.js';

type Tx = Prisma.TransactionClient;
const uuid = z.string().uuid();
const file = z
  .object({
    name: z
      .string()
      .trim()
      .min(1)
      .max(180)
      .refine((name) => !/[\\/\p{Cc}]/u.test(name)),
    data: z
      .string()
      .min(4)
      .max(14 * 1024 * 1024)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/),
  })
  .optional();
const input = z.discriminatedUnion('action', [
  z.object({ action: z.literal('comment'), taskId: uuid, body: z.string().trim().max(2000), file }),
  z.object({
    action: z.literal('save'),
    kind: z.enum(['submission', 'guide', 'template']),
    title: z.string().trim().min(2).max(180),
    section: z.string().trim().min(1).max(90),
    body: z.string().max(60000),
    base: uuid.optional(),
    eventId: uuid.optional(),
    category: z
      .enum(['general', 'report', 'proposal', 'letter', 'artwork', 'photo', 'video', 'reel'])
      .default('general'),
    taskId: uuid.optional(),
    file,
    remove: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('share'),
    id: uuid,
    enabled: z.boolean(),
  }),
  z.object({
    action: z.literal('decide'),
    id: uuid,
    step: z.enum(['submit', 'endorse', 'approve', 'return', 'withdraw', 'retire', 'restore']),
    note: z.string().trim().max(1500).default(''),
  }),
]);
const meta = { select: { name: true, mime: true, id: true, expiresAt: true } };
const denied = (): never => {
  throw new ForbiddenException('This action requires a current appointment in this committee.');
};
const conflict = (): never => {
  throw new ConflictException(
    'This version changed or is no longer eligible. Refresh and try again.',
  );
};

export async function access(tx: Tx, actor: string, code: string) {
  const committee = await tx.committee.findUnique({ where: { code } });
  if (!committee) throw new NotFoundException();
  const id = committee.id,
    now = new Date();
  const policy = await currentPolicy(tx);
  const active = {
    termStart: { lte: now },
    OR: [{ termEnd: null }, { termEnd: { gt: now } }],
    user: {
      applicant: false,
      status: 'active',
      OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
    },
  };
  const roles = await tx.roleAssignment.findMany({
    where: { userId: actor, ...active },
    include: { role: true },
  });
  const codes = roles.map((a) => a.role.code as RoleCode);
  const president = codes.includes('president'),
    lead = president || codes.includes('vp');
  const scoped = roles.filter((a) => a.committeeId === id).map((a) => a.role.code);
  if (
    (!lead && !scoped.some((r) => ['core', 'subcore', 'committee'].includes(r))) ||
    (!president && policy.hiddenCommittees.includes(id))
  )
    denied();
  const head =
    scoped.includes('core') ||
    (president &&
      !(await tx.roleAssignment.count({
        where: { ...active, committeeId: id, role: { code: 'core' } },
      })));
  const edit = head || president;
  const rule = policy.work?.find((w) => w.id === id) ?? {
    guides: true,
    templates: true,
    fileRequired: false,
    maxMB: 10,
    reminders: true,
  };
  const upload =
    president ||
    (!policy.uploadsOff.includes(id) &&
      effectiveAccess(codes, actor, policy).includes(PermissionCode.ASSETS_UPLOAD));
  return { id, head, edit, lead, upload, rule, president, documents: policy.documents ?? defaults };
}
type Rights = Awaited<ReturnType<typeof access>>;
const enabled = (r: Rights, kind: string) =>
  kind === 'guide' ? r.rule.guides : kind === 'template' ? r.rule.templates : true;
type WithTask = WorkVersion & { task?: { assignedToId: string | null } | null };
const readable = (r: Rights, actor: string, v: WithTask) =>
  enabled(r, v.kind) &&
  (r.edit ||
    r.lead ||
    v.state === 'published' ||
    (v.kind === 'submission' && (v.author === actor || v.task?.assignedToId === actor)));
const canEdit = (r: Rights, id: string, v: WithTask) =>
  v.kind === 'submission'
    ? v.taskId
      ? v.task?.assignedToId === id
      : v.author === id || r.president
    : r.edit;

@Injectable()
export class Library {
  constructor(
    private db: PrismaService,
    private storage: WorkspaceAssetStorageService,
  ) {}
  async list(actor: string, code: string) {
    const r = await access(this.db, actor, code);
    const versions = await this.db.workVersion.findMany({
      where: { committeeId: r.id },
      orderBy: { createdAt: 'desc' },
      include: { file: meta, task: { select: { assignedToId: true } } },
    });
    const comments = await this.db.taskComment.findMany({
      where: { task: { committeeId: r.id } },
      orderBy: { createdAt: 'asc' },
      include: { file: meta },
    });
    const authors = await this.db.user.findMany({
      where: { id: { in: comments.map((c) => c.author) } },
      select: { id: true, name: true },
    });
    return {
      rights: r,
      events: await this.db.event.findMany({
        where: { filesClosed: false, state: { not: 'cancelled' }, planId: { not: null } },
        select: { id: true, title: true, startsAt: true, posterUrl: true },
        orderBy: { startsAt: 'desc' },
      }),
      assignments: await this.db.task.findMany({
        where: { committeeId: r.id },
        select: {
          id: true,
          title: true,
          assignedToId: true,
          dueDate: true,
          status: true,
          official: true,
          assignedTo: { select: { name: true } },
        },
      }),
      versions: versions
        .filter((v) => readable(r, actor, v))
        .map((v) => ({
          ...v,
          file: v.file?.expiresAt && v.file.expiresAt <= new Date() ? null : v.file,
          editable: canEdit(r, actor, v),
          decisions: r.lead || r.edit || actor === v.author ? v.decisions : [],
        })),
      comments: comments.map((c) => ({
        ...c,
        file: c.file?.expiresAt && c.file.expiresAt <= new Date() ? null : c.file,
        name: authors.find((u) => u.id === c.author)?.name ?? 'Former contributor',
      })),
    };
  }
  async download(actor: string, code: string, id: string) {
    const r = await access(this.db, actor, code);
    const versions = await this.db.workVersion.findMany({
      where: { committeeId: r.id, fileId: id },
      include: { task: { select: { assignedToId: true } } },
    });
    if (
      !versions.some((v) => readable(r, actor, v)) &&
      !(await this.db.taskComment.count({ where: { fileId: id, task: { committeeId: r.id } } }))
    )
      throw new NotFoundException();
    const f = await this.db.workFile.findUniqueOrThrow({ where: { id } });
    const inline = [...pictures, 'video/mp4', 'audio/mpeg', 'audio/wav'].includes(f.mime);
    return streamFile(this.db, f, inline);
  }
  async change(actor: string, code: string, raw: unknown) {
    const parsed = input.safeParse(raw);
    if (!parsed.success) throw new BadRequestException('Check the required fields and attachment.');
    const data = parsed.data;
    return this.db.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
        const r = await access(tx, actor, code),
          committeeId = r.id;
        const audit = async (id: string, action: string, role: string) =>
          tx.auditLog.create({
            data: {
              actorId: actor,
              targetId: id,
              targetType: action === 'comment' ? 'task_comment' : 'work_version',
              action: 'WORK_' + action.toUpperCase(),
              afterJson: { committeeId, role },
            },
          });
        const store = async (f: z.infer<typeof file>, category = 'general') => {
          if (!f) return null;
          if (!r.upload) denied();
          const bytes = Buffer.from(f.data, 'base64');
          if (bytes.length > r.rule.maxMB * 1024 * 1024)
            throw new BadRequestException('File exceeds committee limit.');
          const video =
            code === 'motion' &&
            /\.mp4$/i.test(f.name) &&
            bytes.length > 16 &&
            bytes.toString('ascii', 4, 8) === 'ftyp';
          const mime = video ? 'video/mp4' : this.storage.validateFormat(bytes, f.name);
          if (
            (['photo', 'artwork'].includes(category) && !pictures.includes(mime)) ||
            (['reel', 'video'].includes(category) && !video) ||
            (['report', 'proposal', 'letter'].includes(category) && mime !== 'application/pdf')
          )
            throw new BadRequestException(
              'Use PDF for documents, JPEG, PNG or WebP for images and MP4 for videos.',
            );
          if (code === 'motion' && (video || mime.startsWith('image/'))) {
            const expiresAt = new Date(Date.now() + r.documents.days * 86400000);
            const frow = await tx.workFile.create({
              data: { name: f.name, mime, expiresAt, bytes: Buffer.alloc(0) },
              select: { id: true },
            });
            await tx.motionPayload.create({ data: { id: frow.id, bytes } });
            return frow.id;
          }
          return (
            await tx.workFile.create({ data: { name: f.name, mime, bytes }, select: { id: true } })
          ).id;
        };
        const task = async (id: string) =>
          tx.task.findFirstOrThrow({
            where: { id, committeeId, OR: [{ eventId: null }, { event: { filesClosed: false } }] },
          });
        const version = async (id: string) => {
          const v = await tx.workVersion.findFirst({
            where: { id, committeeId },
            include: { file: meta, task: { select: { assignedToId: true } } },
          });
          if (!v || !readable(r, actor, v)) throw new NotFoundException();
          if (v.file?.expiresAt && v.file.expiresAt <= new Date()) conflict();
          return v;
        };
        if (data.action === 'share') {
          const v = await version(data.id);
          if (v.state !== 'published' || !v.eventId || !v.fileId) conflict();
          if (v.category === 'report') {
            if (!r.president) denied();
            await tx.workVersion.update({
              where: { id: v.id },
              data: { mentorAccess: data.enabled },
            });
          } else if (v.category === 'artwork' && v.eventId) {
            if (!r.lead || (!r.documents.artwork && data.enabled)) denied();
            if (!data.enabled)
              await tx.event.updateMany({
                where: { id: v.eventId, posterUrl: poster(v.id) },
                data: { posterUrl: null },
              });
            else
              await tx.event.update({
                where: { id: v.eventId },
                data: { posterUrl: poster(v.id) },
              });
          } else denied();
          await audit(
            v.id,
            (data.enabled ? 'share_' : 'unshare_') + v.category,
            r.president ? 'president' : 'vp',
          );
          return { id: v.id };
        }
        if (data.action === 'comment') {
          await task(data.taskId);
          if (!data.body && !data.file)
            throw new BadRequestException('Write a comment or attach a file.');
          const c = await tx.taskComment.create({
            data: {
              taskId: data.taskId,
              body: data.body,
              author: actor,
              fileId: await store(data.file),
            },
          });
          await audit(c.id, 'comment', 'participant');
          return { id: c.id };
        }
        const source =
          data.action === 'decide'
            ? await version(data.id)
            : data.base
              ? await version(data.base)
              : null;
        const last = source
          ? await tx.workVersion.findFirst({
              where: { series: source.series },
              orderBy: { number: 'desc' },
            })
          : null;
        if (data.action === 'save' || data.step === 'restore') {
          if (source && !source.taskId && !canEdit(r, actor, source)) denied();
          if (source && data.action === 'save' && last?.id !== source.id) conflict();
          const values = data.action === 'save' ? data : source!;
          const { kind, title, section, body, category } = values;
          const eventId = source?.eventId ?? values.eventId ?? null;
          if (source && category !== source.category) conflict();
          if (category !== 'general') {
            const required = ['report', 'proposal', 'letter'].includes(category)
              ? 'documentation'
              : category === 'artwork'
                ? 'graphics'
                : 'motion';
            if (code !== required || kind !== 'submission' || !eventId) denied();
          }
          if (
            eventId &&
            !(await tx.event.count({
              where: {
                id: eventId,
                filesClosed: false,
                state: { not: 'cancelled' },
                planId: { not: null },
              },
            }))
          )
            conflict();
          if (!enabled(r, kind) || (kind !== 'submission' && !r.edit)) denied();
          if (source && kind !== source.kind) conflict();
          const taskId = source ? source.taskId : (values.taskId ?? null);
          if (taskId) {
            const t = await task(taskId);
            if (
              kind !== 'submission' ||
              !t.official ||
              t.assignedToId !== actor ||
              t.status === 'cancelled'
            )
              denied();
            if (eventId && t.eventId && t.eventId !== eventId) conflict();
            if (!source && (await tx.workVersion.count({ where: { taskId } }))) conflict();
          }
          let fileId = source?.fileId ?? null;
          if (data.action === 'save') {
            if (data.remove) fileId = null;
            if (data.file) fileId = await store(data.file, category);
          }
          if (category !== 'general' && !fileId)
            throw new BadRequestException('Attach the finished event file.');
          if (body.includes('{{file}}') && (!fileId || body.split('{{file}}').length > 2))
            throw new BadRequestException('Use one file marker with an attachment.');
          if (!body.trim() && !fileId) throw new BadRequestException('Add text or a file.');
          if (last && ['submitted', 'endorsed'].includes(last.state)) conflict();
          const v = await tx.workVersion.create({
            data: {
              author: actor,
              kind,
              category,
              eventId,
              title,
              section,
              body,
              taskId,
              fileId,
              committeeId,
              series: source?.series ?? randomUUID(),
              number: (last?.number ?? 0) + 1,
            },
          });
          await audit(
            v.id,
            data.action === 'save' ? 'draft' : 'restore',
            kind === 'submission' ? 'contributor' : 'editor',
          );
          return { id: v.id };
        }
        if (!source) throw new NotFoundException();
        const { step, note } = data;
        if (!['withdraw', 'retire'].includes(step) && source.id !== last?.id) conflict();
        let state: string, role: string;
        switch (step) {
          case 'submit':
            if (!canEdit(r, actor, source) || (source.taskId && source.author !== actor)) denied();
            if (source.state !== 'draft') conflict();
            if (source.kind === 'submission' && r.rule.fileRequired && !source.fileId)
              throw new BadRequestException('A file is required for this submission.');
            state = 'submitted';
            role = 'contributor';
            break;
          case 'endorse':
          case 'approve':
          case 'return': {
            const first = source.state === 'submitted';
            if (!first && source.state !== 'endorsed') conflict();
            if ((first && !r.head) || (!first && !r.lead)) denied();
            if (step !== 'return' && step !== (first ? 'endorse' : 'approve')) conflict();
            if (step === 'return' && !note)
              throw new BadRequestException('Give a reason for returning the work.');
            state = step === 'return' ? 'returned' : first ? 'endorsed' : 'published';
            role = first ? 'head' : r.president ? 'president' : 'vp';
            break;
          }
          case 'retire':
          case 'withdraw':
            if (source.state !== 'published') conflict();
            if (step === 'retire' ? source.kind === 'submission' || !r.edit : !r.lead) denied();
            state = step === 'retire' ? 'retired' : 'withdrawn';
            role = step === 'retire' ? 'editor' : 'leadership';
            break;
        }
        if (
          ['endorsed', 'published'].includes(state) &&
          source.kind === 'submission' &&
          r.rule.fileRequired &&
          !source.fileId
        )
          throw new BadRequestException('Return this work for a required file.');
        if (
          source.eventId &&
          source.category === 'artwork' &&
          ['published', 'withdrawn'].includes(state)
        ) {
          const current = await tx.workVersion.findFirst({
            where: { series: source.series, state: 'published' },
          });
          if (current)
            await tx.event.updateMany({
              where: { id: source.eventId, posterUrl: poster(current.id) },
              data: { posterUrl: null },
            });
        }
        if (state === 'published')
          await tx.workVersion.updateMany({
            where: { series: source.series, state: 'published' },
            data: { state: 'superseded' },
          });
        const decisions = [
          ...(source.decisions as Prisma.JsonArray),
          { actor, step, note, role, at: new Date().toISOString() },
        ];
        await tx.workVersion.update({ where: { id: source.id }, data: { state, decisions } });
        if (
          source.taskId &&
          !(step === 'withdraw' && ['submitted', 'endorsed'].includes(last?.state ?? ''))
        ) {
          const t = await task(source.taskId);
          if (t.status === 'cancelled' || (step === 'submit' && source.author !== t.assignedToId))
            conflict();
          await tx.task.update({
            where: { id: t.id, updatedAt: t.updatedAt },
            data: {
              status:
                state === 'published'
                  ? 'completed'
                  : ['submitted', 'endorsed'].includes(state)
                    ? 'review'
                    : 'in_progress',
            },
          });
        }
        await audit(source.id, step, role);
        return { id: source.id, state };
      },
      { timeout: 15000 },
    );
  }
}
@NoStore()
@Authenticated()
@Controller('workspaces/:committeeCode/library')
export class LibraryController {
  constructor(private service: Library) {}
  @Get() list(@ReqUser() u: CurrentUser, @Param('committeeCode') code: string) {
    return this.service.list(u.id, code);
  }
  @Post() change(
    @ReqUser() u: CurrentUser,
    @Param('committeeCode') code: string,
    @Body() body: unknown,
  ) {
    return this.service.change(u.id, code, body);
  }
  @Get('files/:id') file(
    @ReqUser() u: CurrentUser,
    @Param('committeeCode') code: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.download(u.id, code, id);
  }
}
