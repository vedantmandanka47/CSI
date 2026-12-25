import { achievements } from './achievements.js';
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import {
  CurrentUser,
  PermissionCode,
  defaultCommunications,
  effectiveAccess,
  RoleCode,
} from '@csi/shared';
import { NoStore, ReqUser, RequirePermission } from '../../common/decorators/index.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { EmailService } from '../../infra/email/email.service.js';
import { env } from '../../config/env.js';

const announcement = z
  .object({
    title: z.string().trim().min(2).max(120),
    body: z.string().trim().min(2).max(3000),
    expiresAt: z.string().datetime(),
    audience: z.enum(['all', 'member', 'core', 'subcore', 'vp', 'treasurer', 'faculty', 'mentor']),
  })
  .strict();
const active = (now: Date) => ({
  termStart: { lte: now },
  OR: [{ termEnd: null }, { termEnd: { gt: now } }],
});
const visible = (now: Date) => ({ expiresAt: { gt: now }, withdrawnAt: null });
const fields = {
  id: true,
  title: true,
  body: true,
  audience: true,
  expiresAt: true,
  createdAt: true,
};
async function access(tx: Prisma.TransactionClient, id: string) {
  const now = new Date();
  const policy = await currentPolicy(tx);
  const defaults = policy.communications ?? defaultCommunications;
  const user = await tx.user.findUniqueOrThrow({
    where: { id },
    select: {
      applicant: true,
      status: true,
      noticeFeed: true,
      noticeEmail: true,
      membershipExpiresAt: true,
      roleAssignments: {
        where: active(now),
        select: {
          role: { select: { code: true } },
          committeeId: true,
          committee: { select: { code: true } },
        },
      },
    },
  });
  const roles = user.roleAssignments
    .map((a) => a.role.code as RoleCode)
    .filter(
      (r) =>
        r !== RoleCode.ADMIN &&
        (!user.membershipExpiresAt || user.membershipExpiresAt > now || r === 'mentor'),
    );
  if (!roles.length && !user.membershipExpiresAt) roles.push(RoleCode.MEMBER);
  if (
    user.applicant ||
    user.status !== 'active' ||
    !effectiveAccess(roles, id, policy).includes(PermissionCode.SELF_DASHBOARD)
  )
    throw new ForbiddenException();
  if (roles.includes('committee') && !roles.includes('subcore')) roles.push('subcore');
  const president = roles.includes('president');
  const leadership = president || roles.includes('vp');
  const finance = roles.includes('treasurer');
  const canPublish = president || (leadership && defaults.vpPublish);
  const teams = user.roleAssignments.flatMap((a) =>
    a.committeeId && (president || !policy.hiddenCommittees.includes(a.committeeId))
      ? [a.committeeId]
      : [],
  );
  return {
    awardsAccess:
      leadership ||
      user.roleAssignments.some(
        (a) =>
          a.committee?.code === 'graphics' &&
          teams.includes(a.committeeId!) &&
          ['core', 'subcore', 'committee'].includes(a.role.code) &&
          roles.some((r) => r === a.role.code),
      ),
    showReport: policy.achievements?.dashboard ?? true,
    roles,
    teams,
    blocked: president ? [] : policy.hiddenCommittees,
    heads: user.roleAssignments.flatMap((a) =>
      a.role.code === 'core' && a.committeeId && teams.includes(a.committeeId)
        ? [a.committeeId]
        : [],
    ),
    leadership,
    finance,
    canPublish,
    defaults,
    feed: user.noticeFeed ?? defaults.feed,
    email: user.noticeEmail ?? defaults.email,
  };
}

@Injectable()
export class HomeService {
  constructor(
    private db: PrismaService,
    private mail: EmailService,
  ) {}
  async read(id: string) {
    const {
      awardsAccess,
      showReport,
      roles,
      teams,
      blocked,
      heads,
      leadership,
      finance,
      canPublish,
      email,
      feed,
    } = await access(this.db, id);
    const now = new Date();
    const [notices, managed, tasks, reviews, counts, drive] = await Promise.all([
      this.db.announcement.findMany({
        where: { ...visible(now), audience: { in: ['all', ...roles] } },
        select: fields,
        orderBy: { createdAt: 'desc' },
      }),
      canPublish
        ? this.db.announcement.findMany({
            where: visible(now),
            select: { id: true, title: true, audience: true, expiresAt: true },
            orderBy: { createdAt: 'desc' },
          })
        : [],
      this.db.task.findMany({
        where: {
          assignedToId: id,
          committeeId: leadership ? { notIn: blocked } : { in: teams },
          status: { notIn: ['done', 'completed', 'cancelled'] },
        },
        select: {
          id: true,
          title: true,
          dueDate: true,
          status: true,
          priority: true,
          committee: { select: { code: true, name: true } },
        },
        orderBy: { dueDate: 'asc' },
        take: 8,
      }),
      this.db.task.findMany({
        where: { committeeId: leadership ? { notIn: blocked } : { in: heads }, status: 'review' },
        select: { id: true, title: true, committee: { select: { name: true, code: true } } },
        orderBy: { dueDate: 'asc' },
        take: 8,
      }),
      leadership || finance || roles.includes('mentor')
        ? this.db.membershipApplication.groupBy({
            by: ['status'],
            _count: true,
            _sum: { paise: true },
          })
        : [],
      leadership
        ? this.db.driveWindow.findUnique({
            where: { type: 'membership' },
            select: { isOpen: true, opensAt: true, closesAt: true, upi: true },
          })
        : null,
    ]);
    const total = (status: string) => counts.find((x) => x.status === status)?._sum.paise ?? 0;
    const count = (status: string) => counts.find((x) => x.status === status)?._count ?? 0;
    return {
      awardsAccess,
      awards: await this.db.award.findMany({
        where: { subject: id, guest: false, pdf: { not: null } },
        select: { id: true, event: { select: { title: true } } },
      }),
      achievements: showReport ? await achievements(this.db, id) : undefined,
      email,
      feed,
      canPublish,
      managed,
      notices,
      schedule: await this.db.eventNotice.findMany({
        where: { userId: id, createdAt: { gt: new Date(+now - 30 * 86400000) } },
        select: { id: true, message: true },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      tasks: tasks.map((t) => ({
        ...t,
        overdue:
          !!t.dueDate && t.dueDate < new Date() && ['todo', 'in_progress'].includes(t.status),
      })),
      reviews,
      driveOpen: leadership
        ? !!(drive?.isOpen && drive.upi && drive.opensAt <= now && drive.closesAt >= now)
        : undefined,
      available: leadership || finance || roles.includes('mentor') ? total('approved') : undefined,
      reserved: leadership || finance ? total('paid') + total('refund_due') : undefined,
      decisions: leadership ? count('paid') : undefined,
      payments: finance || roles.includes('president') ? count('awaiting_payment') : undefined,
      refunds: finance || roles.includes('president') ? count('refund_due') : undefined,
    };
  }
  async preferences(id: string, body: unknown) {
    const data = z
      .object({ email: z.boolean().nullable(), feed: z.boolean().nullable() })
      .strict()
      .parse(body);
    await this.db.user.update({
      where: { id },
      data: { noticeEmail: data.email, noticeFeed: data.feed },
    });
    return { saved: true };
  }
  async change(actorId: string, body: unknown, withdraw?: string) {
    const result = await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
      const rights = await access(tx, actorId);
      if (!rights.canPublish) throw new ForbiddenException();
      const now = new Date();
      let created;
      if (withdraw) {
        const updated = await tx.announcement.updateMany({
          where: { id: withdraw, ...visible(now) },
          data: { withdrawnAt: now },
        });
        if (!updated.count) throw new BadRequestException('Announcement is no longer active.');
      } else {
        const input = announcement.parse(body);
        const expiresAt = new Date(input.expiresAt);
        if (expiresAt <= now) throw new BadRequestException('Choose a future expiry.');
        created = await tx.announcement.create({ data: { ...input, expiresAt, actorId } });
      }
      await tx.auditLog.create({
        data: {
          actorId,
          action: withdraw ? 'NOTICE_WITHDRAW' : 'NOTICE_PUBLISH',
          targetId: withdraw ?? created?.id,
          targetType: 'announcement',
          afterJson: { audience: created?.audience ?? null },
        },
      });
      return created;
    });
    if (!result) return { withdrawn: true };
    // Email only a generic sign-in link. Audience and expiry are checked again when opening it.
    const now = new Date();
    const recipients = await this.db.user.findMany({
      where: {
        applicant: false,
        status: 'active',
        OR: [{ noticeEmail: null }, { noticeEmail: true }],
        ...(result.audience === 'all'
          ? {}
          : {
              roleAssignments: {
                some: {
                  ...active(now),
                  role: {
                    code:
                      result.audience === 'subcore'
                        ? { in: ['committee', 'subcore'] }
                        : result.audience,
                  },
                },
              },
            }),
      },
      select: { id: true, email: true },
    });
    let failed = 0;
    for (let i = 0; i < recipients.length; i += 8) {
      if (
        !(await this.db.announcement.findFirst({
          where: { id: result.id, ...visible(new Date()) },
        }))
      )
        break;
      await Promise.all(
        recipients.slice(i, i + 8).map(async (person) => {
          try {
            const current = await access(this.db, person.id);
            if (
              !current.email ||
              !(result.audience === 'all' || current.roles.some((r) => r === result.audience))
            )
              return;
            const url = new URL('/dashboard?inbox=1', env.PUBLIC_APP_URL).href;
            const sent = await this.mail.sendMail({
              to: person.email,
              subject: 'CSI GCET announcement',
              text: 'Sign in to read a new announcement. ' + url,
              html: '<a href="' + url + '">Sign in to read a new CSI announcement</a>',
            });
            if (!sent) failed++;
          } catch (err) {
            if (!(err instanceof ForbiddenException)) failed++;
          }
        }),
      );
    }
    return { id: result.id, failed };
  }
}

@NoStore()
@Controller('me/home')
@RequirePermission(PermissionCode.SELF_DASHBOARD)
export class HomeController {
  constructor(private service: HomeService) {}
  @Get() read(@ReqUser() user: CurrentUser) {
    return this.service.read(user.id);
  }
  @Post('preferences') preferences(@ReqUser() user: CurrentUser, @Body() body: unknown) {
    return this.service.preferences(user.id, body);
  }
  @Post('announcements') publish(@ReqUser() user: CurrentUser, @Body() body: unknown) {
    return this.service.change(user.id, body);
  }
  @Post('announcements/:id/withdraw') withdraw(
    @ReqUser() user: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.change(user.id, null, id);
  }
}
