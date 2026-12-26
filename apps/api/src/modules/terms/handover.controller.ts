import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Logger,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
} from '@nestjs/common';
import { CurrentUser } from '@csi/shared';
import { zipSync, strToU8 } from 'fflate';
import { z } from 'zod';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { Authenticated, NoStore, ReqUser } from '../../common/decorators/index.js';
import { StorageService } from '../../common/storage/storage.service.js';
import { csv } from '../../common/utils/spreadsheet.js';
import { env } from '../../config/env.js';
import { activeTerm, annual, leader } from './handover.js';

const choose = z.object({ digest: z.string().length(64), events: z.array(z.string().uuid()) });
const key = (path: string) => 'workspaces/assets/' + path.replaceAll('\\', '/');
const clean = (s: string) => s.replace(/[^a-zA-Z0-9._ -]/g, '_').replace(/^\.+/, '_');
type Report = Awaited<ReturnType<typeof annual>>['report'];
@NoStore()
@Authenticated()
@Controller('admin/handover')
export class HandoverController {
  constructor(
    private db: PrismaService,
    private storage: StorageService,
  ) {}
  private timer?: NodeJS.Timeout;
  onModuleInit() {
    if (env.NODE_ENV === 'test') return;
    const sweep = () =>
      void this.remove().catch(() => Logger.error('Annual file removal pending retry.'));
    sweep();
    this.timer = setInterval(sweep, 60000);
    this.timer.unref();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  async remove() {
    for (const { path } of await this.db.assetRemoval.findMany()) {
      try {
        if (!(await this.db.committeeAsset.count({ where: { storagePath: path } })))
          await this.storage.delete(key(path));
        await this.db.assetRemoval.deleteMany({ where: { path } });
      } catch {
        Logger.error('Annual asset cleanup will retry.');
      }
    }
  }
  @Get() async review(@ReqUser() actor: CurrentUser) {
    const president = await leader(this.db, actor.id),
      term = await activeTerm(this.db);
    const { report, digest } = await annual(this.db, term);
    const now = new Date();
    const people = president
      ? await this.db.user.findMany({
          where: {
            id: { not: actor.id },
            status: 'active',
            applicant: false,
            OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
            roleAssignments: {
              some: {
                role: { code: 'member' },
                termStart: { lte: now },
                OR: [{ termEnd: null }, { termEnd: { gt: now } }],
              },
            },
          },
          select: { id: true, name: true, email: true },
          orderBy: { name: 'asc' },
        })
      : [];
    return {
      termId: term.id,
      report,
      digest,
      president,
      people,
      history: await this.db.annualReport.findMany({
        select: { termId: true, term: { select: { code: true } } },
      }),
      pendingFiles: await this.db.assetRemoval.count(),
    };
  }
  @Post() async save(@ReqUser() actor: CurrentUser, @Body() body: unknown) {
    const parsed = choose.safeParse(body);
    if (!parsed.success) throw new BadRequestException();
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
      await leader(tx, actor.id);
      const term = await activeTerm(tx),
        { report, digest } = await annual(tx, term);
      const { events } = parsed.data;
      if (
        parsed.data.digest !== digest ||
        events.some((id) => !report.items.some((i) => i.id === id && i.unfinished))
      )
        throw new ConflictException('Reopen the handover and select unfinished events.');
      await tx.event.updateMany({
        where: { id: { in: report.items.map((i) => i.id) } },
        data: { transferWork: false },
      });
      await tx.event.updateMany({ where: { id: { in: events } }, data: { transferWork: true } });
      await tx.auditLog.create({
        data: {
          action: 'HANDOVER_SELECTION',
          actorId: actor.id,
          targetId: term.id,
          targetType: 'term',
          afterJson: { events },
        },
      });
      return { saved: true };
    });
  }
  @Get('report/:id') async report(
    @ReqUser() actor: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await leader(this.db, actor.id);
    const saved = await this.db.annualReport.findUnique({ where: { termId: id } });
    const term = await this.db.academicTerm.findUnique({ where: { id } });
    if (!term || (!saved && !term.isCurrent)) throw new NotFoundException();
    const report = saved
      ? (saved.summary as unknown as Report)
      : (await annual(this.db, term)).report;
    return new StreamableFile(
      csv([
        ['Academic term', 'Events held', 'Closing INR', 'Reserved INR', 'Opening INR'],
        [
          report.term,
          String(report.ran),
          report.available / 100,
          report.reserved / 100,
          report.opening / 100,
        ],
        [],
        [
          'Event',
          'Date (IST)',
          'Status',
          'Held',
          'Verified attendees',
          'Carried forward',
          'Documents',
        ],
        ...report.items.map((e) => [
          e.title,
          new Date(e.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }),
          e.state,
          e.ran ? 'Yes' : 'No',
          String(e.count),
          e.carry ? 'Yes' : 'No',
          String(e.documents),
        ]),
      ]),
      { type: 'text/csv', disposition: 'attachment; filename="annual-report.csv"' },
    );
  }
  @Get('archive/:id') async archive(
    @ReqUser() actor: CurrentUser,
    @Param('id', ParseUUIDPipe) eventId: string,
  ) {
    if (!(await leader(this.db, actor.id))) throw new ForbiddenException();
    const term = await activeTerm(this.db),
      { report, digest } = await annual(this.db, term);
    if (!report.items.some((e) => e.id === eventId)) throw new NotFoundException();
    const event = await this.db.event.findUniqueOrThrow({
      where: { id: eventId },
      include: { plan: true },
    });
    const where = { OR: [{ eventId }, { task: { eventId } }] };
    const files: Record<string, Uint8Array> = {
      'event.json': strToU8(JSON.stringify(event, null, 2)),
    };
    const versions = await this.db.workVersion.findMany({ where });
    const comments = await this.db.taskComment.findMany({ where: { task: { eventId } } });
    files['history.json'] = strToU8(JSON.stringify({ versions, comments }, null, 2));
    for (const v of [...versions, ...comments]) {
      if (!v.fileId) continue;
      const file = await this.db.workFile.findUniqueOrThrow({
        where: { id: v.fileId },
        include: { temporary: true },
      });
      if (file.expiresAt && file.expiresAt <= new Date()) continue;
      files['versions/' + v.id + '-' + clean(file.name)] = file.temporary?.bytes ?? file.bytes;
    }
    for (const a of await this.db.committeeAsset.findMany({ where })) {
      files['assets/' + a.id + '-' + clean(a.fileName)] = await this.storage.get(
        key(a.storagePath),
      );
    }
    await this.db.auditLog.create({
      data: {
        action: 'HANDOVER_DOWNLOAD',
        actorId: actor.id,
        targetType: 'event',
        targetId: eventId,
        afterJson: { digest },
      },
    });
    return new StreamableFile(Buffer.from(zipSync(files, { level: 0 })), {
      type: 'application/zip',
      disposition: 'attachment; filename="event-' + eventId + '.zip"',
    });
  }
}
