import { windowFor } from '../maintenance/lifecycle.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, DriveWindow } from '@prisma/client';
import { z } from 'zod';
import QRCode from 'qrcode';
import { PrismaService } from '../../infra/prisma/prisma.service.js';

const plan = z.object({
  years: z.number().int().min(1).max(20),
  paise: z.number().int().min(1).max(1000000000),
});
const terms = z.object({
  plans: z
    .array(plan)
    .min(1)
    .max(20)
    .refine(
      (items) => new Set(items.map((x) => x.years)).size === items.length,
      'Select distinct durations',
    ),
  upi: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{2,128}@[a-zA-Z0-9]{2,64}$/),
  finishPending: z.boolean(),
});
const method = z.enum(['gpay', 'cash']);
const reference = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_./-]{3,80}$/)
  .transform((v) => v.toUpperCase());
const reason = z.string().trim().min(3).max(500);
const expiry = z.string().date();
const action = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('confirm'), reference }),
  z.object({ kind: z.literal('approve'), expiry }),
  z.object({ kind: z.literal('correct'), expiry, reason }),
  z.object({ kind: z.literal('reject'), reason }),
  z.object({ kind: z.literal('refund'), reference, method }),
]);
const leaders = ['president', 'vp'];
const finance = ['treasurer'];
type Tx = Prisma.TransactionClient;
function open(d: DriveWindow | null) {
  const now = new Date();
  return !!d && d.isOpen && d.opensAt <= now && now <= d.closesAt;
}
const eligible = {
  enrollmentNo: true,
  applicant: true,
  status: true,
  membershipExpiresAt: true,
  roleAssignments: {
    where: { role: { code: 'member' } },
    select: { termStart: true, termEnd: true },
  },
} as const;
function canRenew(user: {
  enrollmentNo: string | null;
  applicant: boolean;
  status: string;
  membershipExpiresAt: Date | null;
  roleAssignments: { termStart: Date; termEnd: Date | null }[];
}) {
  const now = new Date();
  return (
    !user.applicant &&
    user.status === 'active' &&
    !!user.enrollmentNo &&
    (!!user.membershipExpiresAt ||
      user.roleAssignments.some((a) => a.termStart <= now && (!a.termEnd || a.termEnd > now)))
  );
}
const drive = (tx: Tx) => tx.driveWindow.findUnique({ where: { type: 'membership' } });
async function staff(tx: Tx, userId: string, codes: string[]) {
  const now = new Date();
  const assignment = await tx.roleAssignment.findFirst({
    where: {
      userId,
      user: {
        status: 'active',
        applicant: false,
        OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
      },
      role: { code: { in: codes } },
      termStart: { lte: now },
      OR: [{ termEnd: null }, { termEnd: { gt: now } }],
    },
    orderBy: { role: { code: 'asc' } }, // Prefer President when more than one office qualifies.
    include: { role: true },
  });
  if (!assignment) throw new ForbiddenException('An active appointment is required.');
  return assignment.role.code;
}
function audit(
  tx: Tx,
  actorId: string,
  role: string,
  targetId: string,
  kind: string,
  details: Prisma.InputJsonObject,
) {
  return tx.auditLog.create({
    data: {
      actorId,
      targetId,
      targetType: kind === 'terms' ? 'drive_window' : 'membership_application',
      action: 'MEMBERSHIP_' + kind.toUpperCase(),
      afterJson: { ...details, role },
    },
  });
}

@Injectable()
export class MembershipService {
  constructor(private prisma: PrismaService) {}
  // Share the appointment lock with handovers. Recheck authority and payment state inside it.
  private async write<T>(fn: (tx: Tx) => Promise<T>) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
        await tx.$queryRaw`SELECT id FROM drive_windows WHERE type='membership' FOR UPDATE`;
        return fn(tx);
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')
        throw new ConflictException(
          'Enrollment, application or payment reference already recorded.',
        );
      throw e;
    }
  }
  terms(actor: string, body: unknown) {
    const reset = z
      .object({ reset: z.literal(true) })
      .strict()
      .safeParse(body).success;
    const input = reset ? { plans: [], upi: null, finishPending: true } : terms.parse(body);
    return this.write(async (tx) => {
      const role = await staff(tx, actor, ['president']);
      const d = await drive(tx);
      if (!d) throw new BadRequestException('Schedule a membership drive first.');
      if (
        reset &&
        (await tx.membershipApplication.count({ where: { status: 'awaiting_payment' } }))
      )
        throw new ConflictException(
          'Finish or reject unpaid applications before clearing payment details.',
        );
      await tx.driveWindow.update({ where: { id: d.id }, data: input });
      await audit(tx, actor, role, d.id, 'terms', input);
      return { saved: true };
    });
  }
  async mine(userId: string) {
    const [d, user, items] = await this.prisma.$transaction([
      drive(this.prisma),
      this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: eligible }),
      this.prisma.membershipApplication.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const pending = items.find((a) => a.status === 'awaiting_payment');
    const accepting = !!pending?.renewal || open(d) || !!d?.finishPending;
    const upi = pending?.method === 'gpay' && accepting ? d?.upi : null;
    const qr =
      upi && pending
        ? await QRCode.toDataURL(
            'upi://pay?' +
              new URLSearchParams({
                pa: upi,
                pn: 'CSI GCET',
                am: (pending.paise / 100).toFixed(2),
                cu: 'INR',
                tn: 'CSI ' + pending.id,
              }).toString(),
            { width: 300 },
          )
        : null;
    const policy = await currentPolicy(this.prisma);
    const methods = policy.membership?.methods ?? 'both';
    const now = new Date();
    const state = user.membershipExpiresAt ? await windowFor(this.prisma, userId, now) : null;
    const recovery =
      state && state.expiry <= now
        ? {
            held: state.held,
            deadline: state.deadline,
            ready:
              !state.held &&
              state.deadline > now &&
              !!(await this.prisma.recovery.count({
                where: {
                  userId,
                  deadline: state.deadline,
                  expiry: state.expiry,
                  zip: { not: null },
                },
              })),
          }
        : null;
    const renewal =
      (!state || state.held || state.deadline > now) &&
      canRenew(user) &&
      policy.communications?.renewals !== false;
    return {
      recovery,
      enrollmentNo: user.enrollmentNo,
      renewal,
      items,
      accepting,
      upi,
      qr,
      methods,
      plans: (renewal || open(d)) && d?.upi ? d.plans : [],
    };
  }
  apply(userId: string, body: unknown, renewal = false) {
    const input = plan
      .extend({
        method,
        enrollment: z
          .string()
          .trim()
          .regex(/^[a-zA-Z0-9]{6,20}$/)
          .optional(),
      })
      .parse(body);
    return this.write(async (tx) => {
      const d = await drive(tx);
      if ((!renewal && !open(d)) || !d?.upi)
        throw new ForbiddenException('Applications are closed.');
      const policy = await currentPolicy(tx);
      if (renewal && policy.communications?.renewals === false)
        throw new ForbiddenException('Renewals paused.');
      const methods = policy.membership?.methods ?? 'both';
      if (methods !== 'both' && methods !== input.method)
        throw new ConflictException('Select a currently enabled payment method.');
      if (!terms.parse(d).plans.some((p) => p.years === input.years && p.paise === input.paise))
        throw new ConflictException('Fees changed. Refresh to select a current fee.');
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: eligible });
      if (renewal) {
        const state = await windowFor(tx, userId, new Date());
        if (state && !state.held && state.deadline <= new Date())
          throw new ForbiddenException('Recovery has ended.');
      }
      if (renewal ? !canRenew(user) : !user.applicant || user.status !== 'active')
        throw new ForbiddenException('Verified applicants only.');
      if (!user.enrollmentNo) {
        if (!input.enrollment) throw new BadRequestException('Enrollment number required.');
        await tx.user.update({
          where: { id: userId },
          data: { enrollmentNo: input.enrollment.toUpperCase() },
        });
      }
      const { years, paise, method } = input;
      const item = await tx.membershipApplication.create({
        data: { userId, years, paise, method, renewal },
      });
      await audit(
        tx,
        userId,
        renewal ? 'member' : 'applicant',
        item.id,
        renewal ? 'renew' : 'apply',
        {
          years,
          paise,
          method,
          opensAt: d.opensAt.toISOString(),
          closesAt: d.closesAt.toISOString(),
        },
      );
      return item;
    });
  }
  ledger(actor: string) {
    return this.prisma.$transaction(async (tx) => {
      const role = await staff(tx, actor, [...leaders, ...finance]);
      const invites = (await currentPolicy(tx)).membership?.invites ?? true;
      const history =
        role === 'president'
          ? await tx.auditLog.findMany({
              where: { action: 'MEMBERSHIP_TERMS' },
              select: { id: true, createdAt: true, afterJson: true, actorId: true },
              orderBy: { createdAt: 'desc' },
            })
          : [];
      const d = await drive(tx);
      const items = await tx.membershipApplication.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, enrollmentNo: true } } },
      });
      let available = 0,
        reserved = 0,
        refunded = 0;
      for (const item of items) {
        if (item.status === 'approved') available += item.paise;
        if (['paid', 'refund_due'].includes(item.status)) reserved += item.paise;
        if (item.status === 'refunded') refunded += item.paise;
      }
      return {
        items,
        history,
        invites,
        available,
        reserved,
        refunded,
        drive: d,
        accepting: open(d) || !!d?.finishPending,
      };
    });
  }
  action(actor: string, id: string, body: unknown) {
    const input = action.parse(body);
    return this.write(async (tx) => {
      const role = await staff(
        tx,
        actor,
        input.kind === 'confirm' || input.kind === 'refund' ? finance : leaders,
      );
      const item = await tx.membershipApplication.findUnique({ where: { id } });
      if (!item) throw new NotFoundException();
      const now = new Date();
      const { status, userId } = item;
      let data: Prisma.MembershipApplicationUpdateInput;
      const conflict = () =>
        new ConflictException('This action is unavailable. Refresh the ledger.');
      switch (input.kind) {
        case 'confirm': {
          if (item.reference === input.reference) return item;
          if (status !== 'awaiting_payment') throw conflict();
          const d = await drive(tx);
          if (!item.renewal && !open(d) && !d?.finishPending) throw conflict();
          data = { status: 'paid', receivedAt: now, reference: input.reference };
          break;
        }
        case 'reject':
          if (!['awaiting_payment', 'paid'].includes(status)) throw conflict();
          data = {
            status: status === 'paid' ? 'refund_due' : 'rejected',
            reason: input.reason,
            decidedAt: now,
          };
          break;
        case 'refund':
          if (
            status === 'refunded' &&
            item.refundReference === input.reference &&
            item.refundMethod === input.method
          )
            return item;
          if (status !== 'refund_due') throw conflict();
          data = {
            status: 'refunded',
            refundMethod: input.method,
            refundReference: input.reference,
            refundedAt: now,
          };
          break;
        case 'correct':
        case 'approve': {
          const end = new Date(input.expiry + 'T23:59:59.999+05:30');
          if (status === 'approved' && end.getTime() === item.expiry?.getTime()) return item;
          const first = input.kind === 'approve';
          if (!userId || status !== (first ? 'paid' : 'approved')) throw conflict();
          if (end <= now) throw new BadRequestException('Choose an unexpired date.');
          if (!first) {
            const latest = await tx.membershipApplication.findFirst({
              where: { userId, status: 'approved' },
              orderBy: { decidedAt: 'desc' },
            });
            if (latest?.id !== item.id) throw conflict();
          }
          if (first && item.renewal) {
            const owner = await tx.user.findUniqueOrThrow({
              where: { id: userId },
              select: eligible,
            });
            const prior =
              owner.membershipExpiresAt ??
              owner.roleAssignments.find((a) => a.termStart <= now)?.termEnd;
            if (prior && end <= prior)
              throw new BadRequestException('Renewal must extend the current expiry.');
            await tx.roleAssignment.updateMany({
              where: {
                userId,
                role: { code: 'member' },
                termStart: { lte: now },
                OR: [{ termEnd: null }, { termEnd: { gt: now } }],
              },
              data: { termEnd: now },
            });
          }
          const updated = await tx.user.updateMany({
            where: { id: userId, applicant: first && !item.renewal, status: 'active' },
            data: { applicant: false, membershipExpiresAt: end },
          });
          if (updated.count !== 1) throw conflict();
          if (first) {
            await tx.roleAssignment.create({
              data: {
                user: { connect: { id: userId } },
                role: { connect: { code: 'member' } },
                termStart: now,
                termEnd: end,
              },
            });
          } else {
            const changed = await tx.roleAssignment.updateMany({
              where: { userId, role: { code: 'member' }, termEnd: item.expiry },
              data: { termEnd: end },
            });
            if (changed.count !== 1) throw conflict();
          }
          await tx.recovery.deleteMany({ where: { userId } });
          data = { status: 'approved', expiry: end, ...(first ? { decidedAt: now } : {}) };
          break;
        }
      }
      const result = await tx.membershipApplication.update({ where: { id }, data });
      await audit(tx, actor, role, id, input.kind, {
        ...input,
        from: status,
        to: result.status,
        previousExpiry: item.expiry?.toISOString() ?? null,
        paise: item.paise,
      });
      return result;
    });
  }
}
