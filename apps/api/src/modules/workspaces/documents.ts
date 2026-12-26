import {
  Controller,
  Get,
  Logger,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  StreamableFile,
} from '@nestjs/common';
import { Prisma, WorkFile } from '@prisma/client';
import { CurrentUser } from '@csi/shared';
import { Authenticated, Public, NoStore, ReqUser } from '../../common/decorators/index.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import { buildContentDispositionHeader } from '../../common/utils/content-disposition.util.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { person } from '../attendance/attendance-rules.js';
import { env } from '../../config/env.js';

export const poster = (id: string) => '/api/documents/artwork/' + id;
export const pictures = ['image/jpeg', 'image/png', 'image/webp'];
export const defaults = { days: 7, photos: true, artwork: true };
type Tx = Prisma.TransactionClient;
export async function streamFile(tx: Tx, file: WorkFile, inline = false) {
  let bytes = file.bytes;
  if (file.expiresAt) {
    if (file.expiresAt <= new Date()) throw new NotFoundException();
    const content = await tx.motionPayload.findUnique({ where: { id: file.id } });
    if (!content) throw new NotFoundException();
    bytes = content.bytes;
  }
  return new StreamableFile(bytes, {
    type: file.mime,
    disposition: inline ? 'inline' : buildContentDispositionHeader(file.name, 'attachment'),
  });
}
export async function purgeMotion(db: PrismaService, now = new Date()) {
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
    const ids = (
      await tx.workFile.findMany({
        where: { expiresAt: { not: null }, OR: [{ expiresAt: { lte: now } }, { temporary: null }] },
        select: { id: true },
      })
    ).map((f) => f.id);
    if (!ids.length) return;
    const where = { fileId: { in: ids } };
    await tx.workVersion.updateMany({ where, data: { fileId: null, state: 'retired' } });
    await tx.taskComment.updateMany({ where, data: { fileId: null } });
    await tx.workFile.deleteMany({ where: { id: { in: ids } } });
  });
}
async function shared(tx: Tx, actor: string, id?: string) {
  const p = await person(tx, actor),
    policy = await currentPolicy(tx),
    settings = policy.documents ?? defaults;
  const lead = p.rank === 3;
  const team = (code: string) =>
    !p.expired &&
    p.roleAssignments.some(
      (a) =>
        a.committee?.code === code &&
        !policy.hiddenCommittees.includes(a.committeeId!) &&
        ['committee', 'subcore', 'core'].includes(a.role.code),
    );
  const scope: Prisma.WorkVersionWhereInput[] = [];
  if (p.roles.includes('faculty') || team('documentation'))
    scope.push({ category: { in: ['report', 'proposal', 'letter', 'artwork'] } });
  if (p.roles.includes('mentor')) scope.push({ category: 'report', mentorAccess: true });
  if (settings.photos && (team('documentation') || team('graphics')))
    scope.push({ category: 'photo' });
  return {
    id,
    state: 'published',
    eventId: { not: null },
    fileId: { not: null },
    committeeId: p.roles.includes('president') ? undefined : { notIn: policy.hiddenCommittees },
    file: {
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() }, temporary: { isNot: null } }],
    },
    OR: lead ? undefined : scope,
  } satisfies Prisma.WorkVersionWhereInput;
}
@NoStore()
@Controller('documents')
export class DocumentsController {
  constructor(private db: PrismaService) {}
  private timer?: NodeJS.Timeout;
  onModuleInit() {
    if (env.NODE_ENV === 'test') return;
    const sweep = () =>
      void purgeMotion(this.db).catch(() =>
        Logger.error('Motion cleanup failed. Retrying in one minute.'),
      );
    sweep();
    this.timer = setInterval(sweep, 60000);
    this.timer.unref();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  @Authenticated() @Get() async list(@ReqUser() u: CurrentUser) {
    return this.db.workVersion.findMany({
      where: await shared(this.db, u.id),
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        number: true,
        category: true,
        event: { select: { title: true, startsAt: true } },
        file: { select: { name: true, expiresAt: true } },
      },
    });
  }
  @Authenticated() @Get(':id/download') async download(
    @ReqUser() u: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const v = await this.db.workVersion.findFirst({
      where: await shared(this.db, u.id, id),
      select: { file: true },
    });
    if (!v?.file) throw new NotFoundException();
    return streamFile(this.db, v.file);
  }
  @Public() @Get('artwork/:id') async image(@Param('id', ParseUUIDPipe) id: string) {
    const policy = await currentPolicy(this.db);
    if (policy.documents?.artwork === false) throw new NotFoundException();
    const v = await this.db.workVersion.findFirst({
      where: {
        id,
        state: 'published',
        category: 'artwork',
        committeeId: { notIn: policy.hiddenCommittees },
        event: {
          posterUrl: poster(id),
          state: { in: ['published', 'registration_open', 'live', 'completed'] },
        },
      },
      select: { file: true },
    });
    if (!v?.file || !pictures.includes(v.file.mime)) throw new NotFoundException();
    return streamFile(this.db, v.file, true);
  }
}
