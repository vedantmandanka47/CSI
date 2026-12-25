import { processAwards } from '../certificates/awards.js';
import { achievements, reportLines } from '../dashboard/achievements.js';
import { deliverChanges } from '../events/event-notices.js';
import {
  Authenticated,
  NoStore,
  ReqUser,
  RequirePermission,
} from '../../common/decorators/index.js';
import {
  Controller,
  Get,
  Injectable,
  Logger,
  NotFoundException,
  SetMetadata,
  StreamableFile,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CurrentUser, defaultCommunications, defaultLifecycle, PermissionCode } from '@csi/shared';
import { strToU8, zipSync } from 'fflate';
import { createHash } from 'node:crypto';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { EmailService } from '../../infra/email/email.service.js';
import { StorageService } from '../../common/storage/storage.service.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import { env } from '../../config/env.js';
import { backup, day, removals } from './lifecycle-files.js';
import { erase, redact } from './erasure.js';

type Tx = Prisma.TransactionClient;
const lock = (tx: Tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
const log = new Logger('MembershipLifecycle');
const config = async (tx: Tx) => (await currentPolicy(tx)).lifecycle ?? defaultLifecycle;

export async function windowFor(tx: Tx, id: string, now: Date) {
  const user = await tx.user.findUnique({
    where: { id },
    select: { membershipExpiresAt: true, email: true, security: { select: { backupEmail: true } } },
  });
  const expiry = user?.membershipExpiresAt;
  if (!expiry) return null;
  const notices = await config(tx);
  const [mentors, renewals] = await Promise.all([
    tx.roleAssignment.findMany({
      where: {
        userId: id,
        role: { code: 'mentor' },
        termStart: { lte: now },
        OR: [{ termEnd: null }, { termEnd: { gt: expiry } }],
      },
    }),
    tx.membershipApplication.findMany({
      where: { userId: id, renewal: true, status: { in: ['paid', 'refund_due', 'refunded'] } },
      select: { status: true, decidedAt: true },
    }),
  ]);
  const held =
    mentors.some((a) => !a.termEnd || a.termEnd > now) || renewals.some((a) => a.status === 'paid');
  const start = Math.max(
    +expiry,
    ...mentors.map((a) => Number(a.termEnd)),
    ...renewals.map((a) => Number(a.decidedAt)),
  );
  return {
    expiry,
    held,
    deadline: new Date(start + 7 * day),
    notices,
    email: user.email,
    backup: user.security?.backupEmail,
  };
}

@Injectable()
export class Lifecycle {
  private timer?: NodeJS.Timeout;
  private running = false;
  constructor(
    private db: PrismaService,
    private mail: EmailService,
    private storage: StorageService,
  ) {}
  onModuleInit() {
    const dir = process.env.CSI_LIFECYCLE_DIR;
    if (env.NODE_ENV === 'test') return;
    const tick = async () => {
      if (this.running) return;
      this.running = true;
      try {
        if (dir) await this.tick(new Date(), dir);
        else {
          await processAwards(this.db, this.mail);
          await deliverChanges(this.db, this.mail);
        }
      } catch {
        log.error('Lifecycle run failed. Check database and private storage access.');
      } finally {
        this.running = false;
      }
    };
    this.timer = setInterval(() => void tick(), 15 * 60000);
    this.timer.unref();
    void tick();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  async archive(id: string, now: Date) {
    const state = await windowFor(this.db, id, now);
    if (!state || state.held || state.expiry > now || state.deadline <= now)
      throw new NotFoundException();
    const row = await this.db.recovery.findUnique({ where: { userId: id } });
    if (!row?.zip || +row.expiry !== +state.expiry || +row.deadline !== +state.deadline)
      throw new NotFoundException();
    return row.zip;
  }
  private async build(id: string) {
    const attendance = await achievements(this.db, id);
    const certs = await this.db.certificate.findMany({
      where: { recipientId: id, revokedAt: null, status: 'generated' },
      select: {
        id: true,
        achievement: true,
        certificateType: true,
        storagePath: true,
        fileHash: true,
      },
    });
    const files: Record<string, Uint8Array> = {};
    files['Achievements.txt'] = strToU8(
      [
        ...reportLines(attendance),
        '',
        'Achievements',
        ...certs.map((c) => c.achievement ?? c.certificateType),
      ].join('\n'),
    );
    for (const award of await this.db.award.findMany({
      where: { subject: id, guest: false, pdf: { not: null } },
      select: { id: true, pdf: true, fingerprint: true },
    })) {
      if (!award.pdf || createHash('sha256').update(award.pdf).digest('hex') !== award.fingerprint)
        throw Error('Invalid signed PDF');
      files['Certificates/' + award.id + '.pdf'] = award.pdf;
    }
    for (const c of certs) {
      if (!c.storagePath) throw Error('Missing PDF');
      const pdf = await this.storage.get('certificates/' + c.storagePath);
      if (c.fileHash && createHash('sha256').update(pdf).digest('hex') !== c.fileHash)
        throw Error('Invalid PDF');
      files['Certificates/' + c.id + '.pdf'] = pdf;
    }
    return Buffer.from(zipSync(files, { level: 0 }));
  }
  private async job(key: string, now: Date, fn: () => Promise<void>) {
    const claimed = await this.db
      .$executeRaw`INSERT INTO lifecycle_jobs(key,attempt) VALUES (${key},${now})
 ON CONFLICT(key) DO UPDATE SET attempt=excluded.attempt,failed=false WHERE lifecycle_jobs.completed IS NULL AND lifecycle_jobs.attempt<=excluded.attempt-interval '15 minutes'`;
    if (!claimed) return;
    try {
      await fn();
      await this.db.lifecycleJob.updateMany({ where: { key }, data: { completed: now } });
    } catch {
      await this.db.lifecycleJob.updateMany({ where: { key }, data: { failed: true } });
      log.error('Lifecycle operation failed: ' + key.split('/').at(-1)?.split(':')[0]);
    }
  }
  async processMember(id: string, now: Date, dir: string) {
    const state = await windowFor(this.db, id, now);
    if (!state) return;
    const { expiry, deadline, held, notices, email, backup: alternate } = state;
    const left = Math.ceil((+expiry - +now) / day);
    const url = new URL('/dashboard', env.PUBLIC_APP_URL).href;
    const send = async (text: string, archive?: Buffer) => {
      for (const to of [email, alternate]) {
        if (!to) continue;
        try {
          if (
            await this.mail.sendMail({
              to,
              subject: 'CSI GCET membership',
              text: text + ' ' + url,
              html: '<p>' + text + '</p><a href="' + url + '">Open your dashboard</a>',
              archive,
            })
          )
            return;
        } catch {
          /* Retry with verified backup */
        }
      }
      throw Error('No delivery');
    };
    if (left > 0) {
      await this.db.recovery.deleteMany({ where: { userId: id } });
      if (notices.reminders.includes(left))
        await this.job(id + '/reminder:' + expiry.getTime() + ':' + left, now, () =>
          send(
            'Your membership expires in ' +
              left +
              (left === 1 ? ' day.' : ' days.') +
              ' Sign in to renew.',
          ),
        );
      return;
    }
    if (held) {
      await this.db.recovery.deleteMany({ where: { userId: id } });
      return;
    }
    if (now >= deadline) {
      await this.db.$transaction(
        async (tx) => {
          await lock(tx);
          const fresh = await windowFor(tx, id, now);
          if (fresh && !fresh.held && now >= fresh.deadline)
            await erase(tx, id, now, fresh.notices.auditMonth, dir);
        },
        { timeout: 30000 },
      );
      return;
    }
    await this.job(id + '/archive:' + deadline.getTime(), now, async () => {
      const existing = await this.db.recovery.findUnique({ where: { userId: id } });
      const zip =
        existing?.zip && +existing.deadline === +deadline ? existing.zip : await this.build(id);
      await this.db.$transaction(async (tx) => {
        await lock(tx);
        const fresh = await windowFor(tx, id, now);
        if (!fresh || fresh.held || +fresh.deadline !== +deadline) throw Error('Changed');
        const data = { expiry, deadline, zip, delivered: false };
        await tx.recovery.upsert({
          where: { userId: id },
          create: { userId: id, ...data },
          update: data,
        });
      });
      const attach = zip.length <= notices.attachmentMB * 1024 * 1024;
      await send(
        'Your membership has expired. ' +
          (attach ? 'Your ZIP is attached. ' : '') +
          'Download your records after signing in before ' +
          deadline.toISOString() +
          '.',
        attach ? Buffer.from(zip) : undefined,
      );
      await this.db.recovery.updateMany({
        where: { userId: id, deadline },
        data: { delivered: true },
      });
    });
  }
  async cleanup(now: Date) {
    const keep = (await config(this.db)).auditMonth;
    for (const row of await this.db.erasure.findMany()) {
      for (const file of row.files as string[]) {
        if (!/^(certificates|passports)\/([a-zA-Z0-9_-]+\/)?[a-zA-Z0-9_-]+\.pdf$/.test(file))
          throw Error('Invalid file key');
        await this.storage.delete(file);
      }
      if ((row.files as string[]).length)
        await this.db.erasure.update({ where: { id: row.id }, data: { files: [] } });
      const until = new Date(row.erasedAt);
      const date = until.getUTCDate();
      until.setUTCMonth(until.getUTCMonth() + 1);
      if (until.getUTCDate() !== date) until.setUTCDate(0);
      if (!keep || now >= until) {
        await redact(this.db, row.id, false);
        await this.db.erasure.delete({ where: { id: row.id } });
      }
    }
  }
  async replay(dir: string, now: Date) {
    await this.db.lifecycleJob.deleteMany({
      where: {
        OR: [
          { key: { contains: '/archive:' } },
          { key: { startsWith: 'backup:' } },
          { key: 'worker' },
        ],
      },
    });
    await this.db.session.deleteMany();
    await this.db.verificationToken.deleteMany();
    await this.db.passwordResetToken.deleteMany();
    for (const record of await removals(dir)) {
      await this.db.$transaction(
        async (tx) => {
          await lock(tx);
          await erase(tx, record.id, record.at, (await config(tx)).auditMonth);
        },
        { timeout: 30000 },
      );
    }
    await this.cleanup(now);
  }
  async remindTasks(now: Date) {
    const policy = await currentPolicy(this.db);
    const tasks = await this.db.task.findMany({
      where: {
        dueDate: { lt: now },
        status: { in: ['todo', 'in_progress'] },
        assignedTo: {
          status: 'active',
          applicant: false,
          OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
        },
      },
      select: {
        id: true,
        dueDate: true,
        committeeId: true,
        assignedTo: {
          select: {
            id: true,
            email: true,
            noticeEmail: true,
            roleAssignments: {
              where: { termStart: { lte: now }, OR: [{ termEnd: null }, { termEnd: { gt: now } }] },
              select: { committeeId: true, role: { select: { code: true } } },
            },
          },
        },
      },
    });
    const url = new URL('/dashboard', env.PUBLIC_APP_URL).href;
    for (const { assignedTo: user, committeeId, id, dueDate } of tasks) {
      if (
        !user ||
        !dueDate ||
        !(user.noticeEmail ?? (policy.communications ?? defaultCommunications).email) ||
        policy.work?.find((w) => w.id === committeeId)?.reminders === false
      )
        continue;
      if (
        !user.roleAssignments.some(
          (a) =>
            a.role.code === 'president' ||
            (!policy.hiddenCommittees.includes(committeeId) &&
              (a.role.code === 'vp' ||
                (a.committeeId === committeeId &&
                  ['core', 'subcore', 'committee'].includes(a.role.code)))),
        )
      )
        continue;
      await this.job(user.id + '/task:' + id + ':' + dueDate.getTime(), now, async () => {
        const text = 'A committee assignment is overdue. Review your tasks on the dashboard.';
        if (
          !(await this.mail.sendMail({
            to: user.email,
            subject: 'CSI GCET overdue task',
            text: text + ' ' + url,
            html: '<p>' + text + '</p><a href="' + url + '">Open your dashboard</a>',
          }))
        )
          throw Error('Task reminder delivery failed');
      });
    }
  }
  async tick(now: Date, dir: string) {
    const settings = await config(this.db);
    const date = new Date(+now + (5.5 - settings.backupHour) * 3600000).toISOString().slice(0, 10);
    await this.job('backup:' + date, now, () => backup(dir, now, settings.backupHour));
    let failed = false;
    const members = await this.db.user.findMany({
      where: { membershipExpiresAt: { lte: new Date(+now + 90 * day) } },
      select: { id: true },
    });
    for (const { id } of members) {
      try {
        await this.processMember(id, now, dir);
      } catch {
        failed = true;
        log.error('Membership processing failed');
      }
    }
    try {
      await this.remindTasks(now);
      await deliverChanges(this.db, this.mail);
      await processAwards(this.db, this.mail);
    } catch {
      failed = true;
      log.error('Task reminder processing failed');
    }
    try {
      await this.cleanup(now);
    } catch {
      failed = true;
      log.error('File or audit cleanup failed');
    }
    await this.db.lifecycleJob.deleteMany({
      where: { attempt: { lt: new Date(+now - 7 * day) }, key: { startsWith: 'backup:' } },
    });
    const data = { attempt: now, completed: failed ? null : now, failed };
    await this.db.lifecycleJob.upsert({
      where: { key: 'worker' },
      create: { key: 'worker', ...data },
      update: data,
    });
  }
  async health() {
    const [worker, lastBackup, failures] = await Promise.all([
      this.db.lifecycleJob.findUnique({ where: { key: 'worker' } }),
      this.db.lifecycleJob.findFirst({
        where: { key: { startsWith: 'backup:' }, completed: { not: null } },
        orderBy: { completed: 'desc' },
      }),
      this.db.lifecycleJob.count({ where: { failed: true } }),
    ]);
    return {
      lastRun: worker?.attempt ?? null,
      lastBackup: lastBackup?.completed ?? null,
      failures,
    };
  }
}

@Controller('membership')
@NoStore()
@SetMetadata('accountAccess', true)
export class RecoveryController {
  constructor(private service: Lifecycle) {}
  @Get('archive')
  @Authenticated()
  async archive(@ReqUser() user: CurrentUser) {
    return new StreamableFile(await this.service.archive(user.id, new Date()), {
      type: 'application/zip',
      disposition: 'attachment; filename="CSI-records.zip"',
    });
  }
  @Get('health')
  @RequirePermission(PermissionCode.SETTINGS_EDIT)
  health() {
    return this.service.health();
  }
}
