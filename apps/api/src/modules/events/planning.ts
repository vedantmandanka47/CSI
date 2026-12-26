import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Post,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { CurrentUser, EventCategory, RoleCode, PermissionCode, effectiveAccess } from '@csi/shared';
import { Authenticated, NoStore, ReqUser } from '../../common/decorators/index.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { EmailService } from '../../infra/email/email.service.js';
import { currentPolicy } from '../../common/utils/account-access.js';
import { queueChange, deliverChanges } from './event-notices.js';

type Tx = Prisma.TransactionClient;
const id = z.string().uuid(),
  date = z.string().datetime(),
  short = z.string().trim().min(1).max(160);
const slot = { venueId: id, start: date, end: date };
const proposal = z.object({
  title: short,
  description: z.string().trim().min(3).max(8000),
  category: z.nativeEnum(EventCategory),
  ...slot,
  count: z.number().int().min(1).max(26),
  interval: z.number().int().min(1).max(365),
  workflow: z.array(short).min(1).max(40),
  skills: z.array(short).max(30),
  sponsors: z.string().max(1000),
  guests: z.string().max(1000),
  questions: z.string().max(2000),
  requestedBy: z.string().max(150),
});
const occurrence = { id, revision: z.number().int().nonnegative() };
const command = z.discriminatedUnion('action', [
  z.object({ action: z.literal('propose'), committeeId: id, details: proposal }),
  z.object({
    action: z.literal('review'),
    id,
    step: z.enum(['endorse', 'approve', 'return']),
    reason: z.string().trim().max(1000).default(''),
  }),
  z.object({ action: z.literal('hold'), id }),
  z.object({ action: z.literal('confirm'), ...occurrence, reference: short }),
  z.object({ action: z.literal('publish'), ...occurrence }),
  z.object({ action: z.literal('cancel'), ...occurrence, reason: short }),
  z.object({ action: z.literal('postpone'), ...occurrence, ...slot, reason: short }),
  z.object({ action: z.literal('outreach'), ...occurrence }),
  z.object({
    action: z.literal('progress'),
    ...occurrence,
    index: z.number().int().min(0).max(39),
  }),
  z.object({
    action: z.literal('registration'),
    ...occurrence,
    url: z
      .string()
      .trim()
      .url()
      .max(2048)
      .refine((v) => {
        try {
          const u = new URL(v);
          return u.protocol === 'https:' && !u.username && !u.password;
        } catch {
          return false;
        }
      }),
    eligibility: short,
    capacity: z.number().int().positive(),
    opens: date,
    closes: date,
    walkIns: z.boolean(),
    checkIn: z.enum(['open', 'list']),
  }),
]);
const deny = (): never => {
  throw new ForbiddenException('This action requires the appropriate current appointment.');
};
const invalid = (msg: string): never => {
  throw new BadRequestException(msg);
};
const stale = (): never => {
  throw new ConflictException('This item changed or is in the wrong stage. Refresh and try again.');
};
async function rights(tx: Tx, actor: string) {
  const now = new Date(),
    policy = await currentPolicy(tx);
  const rows = await tx.roleAssignment.findMany({
    where: {
      termStart: { lte: now },
      OR: [{ termEnd: null }, { termEnd: { gt: now } }],
      AND: [{ OR: [{ userId: actor }, { role: { code: 'core' } }] }],
      user: {
        status: 'active',
        applicant: false,
        OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
      },
    },
    include: { role: true },
  });
  const own = rows.filter((r) => r.userId === actor),
    has = (name: string) => own.some((r) => r.role.code === name);
  const president = has('president'),
    lead = president || has('vp'),
    faculty = has('faculty');
  const codes = own.map((a) => a.role.code as RoleCode);
  const permissions = effectiveAccess(codes, actor, policy);
  // Faculty can submit a proposal without operational event privileges.
  const canPropose =
    permissions.includes(PermissionCode.EVENT_CREATE) ||
    (faculty &&
      !policy.rules.some(
        (rule) =>
          rule.permission === 'event.create' &&
          !rule.allow &&
          (rule.subject === actor || rule.subject === 'faculty'),
      ));
  const canEdit = permissions.includes(PermissionCode.EVENT_EDIT);
  const canReserve = lead && canEdit && permissions.includes(PermissionCode.VENUE_BOOK);
  const committees = await tx.committee.findMany({
    where: president ? {} : { id: { notIn: policy.hiddenCommittees } },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
  const heads = committees
    .filter((c) => {
      const active = rows.filter((a) => a.role.code === 'core' && a.committeeId === c.id);
      return active.some((a) => a.userId === actor) || (president && !active.length);
    })
    .map((c) => c.id);
  if (!lead && !faculty && !heads.length) deny();
  return {
    president,
    canPropose,
    canReserve,
    canEdit,
    lead,
    faculty,
    heads,
    committees: committees.filter((c) => lead || faculty || heads.includes(c.id)),
  };
}
async function checkSlot(
  tx: Tx,
  venueId: string,
  startsAt: Date,
  endsAt: Date,
  exclude?: string,
  capacity?: number,
) {
  if (startsAt <= new Date() || endsAt <= startsAt)
    invalid('Choose a future start and a later end.');
  const venue = await tx.venue.findUnique({ where: { id: venueId } });
  if (!venue?.isActive || !venue.isAvailable)
    throw new BadRequestException('Select an available venue.');
  if (capacity && capacity > venue.capacity)
    invalid('Registration capacity exceeds venue capacity.');
  if (
    await tx.event.count({
      where: {
        venueId,
        id: exclude ? { not: exclude } : undefined,
        state: { not: 'cancelled' },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
    })
  )
    throw new ConflictException('This venue already has a booking during the requested time.');
  return venue.capacity;
}

@NoStore()
@Authenticated()
@Controller('event-planning')
export class PlanningController {
  constructor(
    private db: PrismaService,
    private mail: EmailService,
  ) {}
  @Get() async list(@ReqUser() user: CurrentUser) {
    const r = await rights(this.db, user.id);
    const plans = await this.db.eventPlan.findMany({
      where: { committeeId: { in: r.committees.map((c) => c.id) } },
      orderBy: { createdAt: 'desc' },
      include: { events: { orderBy: { startsAt: 'asc' } } },
    });
    const venues = await this.db.venue.findMany({
      where: { isActive: true, isAvailable: true },
      select: { id: true, name: true, capacity: true },
      orderBy: { name: 'asc' },
    });
    const calendar = await this.db.event.findMany({
      where: { state: { not: 'cancelled' }, venueId: { not: null }, endsAt: { gt: new Date() } },
      select: { venueId: true, startsAt: true, endsAt: true },
      orderBy: { startsAt: 'asc' },
    });
    const budgets = r.lead
      ? await this.db.financeEntry.findMany({
          where: {
            eventId: { in: plans.flatMap((p) => p.events.map((e) => e.id)) },
            kind: 'budget',
            state: { in: ['pending', 'approved'] },
          },
          select: { eventId: true, paise: true, state: true, description: true },
          orderBy: { createdAt: 'desc' },
        })
      : [];
    return {
      rights: r,
      venues,
      calendar,
      plans: plans.map((p) => ({
        ...p,
        events: p.events.map((e) => ({ ...e, budget: budgets.find((b) => b.eventId === e.id) })),
      })),
    };
  }
  @Post() async act(@ReqUser() user: CurrentUser, @Body() raw: unknown) {
    const parsed = command.safeParse(raw);
    if (!parsed.success)
      throw new BadRequestException(
        'Check the required fields, dates and HTTPS registration link.',
      );
    const data = parsed.data,
      actor = user.id;
    const result = await this.db.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
        const r = await rights(tx, actor);
        const audit = async (targetId: string, details: Prisma.InputJsonObject = {}) => {
          await tx.auditLog.create({
            data: {
              actorId: actor,
              targetId,
              targetType: ['propose', 'review', 'hold'].includes(data.action)
                ? 'event_plan'
                : 'event',
              action: 'EVENT_' + data.action.toUpperCase(),
              afterJson: details,
            },
          });
          return { id: targetId };
        };
        const scoped = (committee: string) => r.committees.some((c) => c.id === committee);
        if (data.action === 'propose') {
          const { details, committeeId } = data;
          if (
            !r.canPropose ||
            !scoped(committeeId) ||
            (details.requestedBy && !r.faculty && !r.lead)
          )
            deny();
          if (
            new Date(details.start) <= new Date() ||
            Date.parse(details.start) >= Date.parse(details.end)
          )
            invalid('Check the proposed times.');
          if (
            !(await tx.venue.count({
              where: { id: details.venueId, isActive: true, isAvailable: true },
            }))
          )
            invalid('Choose a venue.');
          const p = await tx.eventPlan.create({ data: { author: actor, committeeId, details } });
          return audit(p.id, { committeeId });
        }
        if (data.action === 'review' || data.action === 'hold') {
          const p = await tx.eventPlan.findUnique({
            where: { id: data.id },
            include: { _count: { select: { events: true } } },
          });
          if (!p || !scoped(p.committeeId)) throw new NotFoundException();
          if (data.action === 'review') {
            const first = p.state === 'submitted';
            if (!first && p.state !== 'endorsed') stale();
            if (!r.canEdit) deny();
            if (first ? !r.heads.includes(p.committeeId) : !r.lead) deny();
            if (data.step !== 'return' && data.step !== (first ? 'endorse' : 'approve')) stale();
            if (data.step === 'return' && !data.reason) invalid('Give a revision reason.');
            const state = data.step === 'return' ? 'returned' : first ? 'endorsed' : 'approved';
            await tx.eventPlan.update({
              where: { id: p.id },
              data: { state, reason: data.reason || null },
            });
            return audit(p.id, { state });
          }
          if (!r.canReserve) deny();
          if (p.state !== 'approved' || p._count.events) stale();
          const d = proposal.parse(p.details);
          for (let i = 0; i < d.count; i++) {
            const offset = i * d.interval * 86400000,
              startsAt = new Date(Date.parse(d.start) + offset),
              endsAt = new Date(Date.parse(d.end) + offset);
            const capacity = await checkSlot(tx, d.venueId, startsAt, endsAt);
            await tx.event.create({
              data: {
                planId: p.id,
                title: d.title,
                slug: 'event-' + randomUUID(),
                description: d.description,
                category: d.category,
                skills: d.skills,
                venueId: d.venueId,
                startsAt,
                endsAt,
                capacity,
              },
            });
          }
          return audit(p.id, { count: d.count });
        }
        if (
          !r.lead ||
          !r.canEdit ||
          (['confirm', 'postpone'].includes(data.action) && !r.canReserve)
        )
          deny();
        const event = await tx.event.findUnique({
          where: { id: data.id },
          include: { plan: true },
        });
        if (!event?.plan || !event.venueId || !scoped(event.plan.committeeId))
          throw new NotFoundException();
        if (event.revision !== data.revision) stale();
        const update: Prisma.EventUncheckedUpdateInput = { revision: { increment: 1 } };
        if (data.action === 'outreach') {
          if (!event.outreach) stale();
          update.outreach = false;
        } else {
          if (event.state === 'cancelled' || event.endsAt <= new Date()) stale();
          switch (data.action) {
            case 'progress': {
              const steps = proposal.parse(event.plan.details).workflow;
              if (data.index >= steps.length) invalid('Unknown workflow step.');
              update.completedSteps = event.completedSteps.includes(data.index)
                ? event.completedSteps.filter((i) => i !== data.index)
                : [...event.completedSteps, data.index];
              break;
            }
            case 'registration':
              if (!r.president) deny();
              if (
                Date.parse(data.opens) >= Date.parse(data.closes) ||
                new Date(data.closes) > event.endsAt
              )
                invalid('Registration must open before closing and close by the end of the event.');
              await checkSlot(
                tx,
                event.venueId,
                event.startsAt,
                event.endsAt,
                event.id,
                data.capacity,
              );
              Object.assign(update, {
                registrationUrl: data.url,
                registrationOpensAt: new Date(data.opens),
                registrationClosesAt: new Date(data.closes),
                capacity: data.capacity,
                walkIns: data.walkIns,
                eligibility: data.eligibility,
                checkIn: data.checkIn,
              });
              break;
            case 'confirm':
              if (event.state !== 'draft' || event.confirmation) stale();
              await checkSlot(tx, event.venueId, event.startsAt, event.endsAt, event.id);
              update.confirmation = data.reference;
              break;
            case 'publish':
              if (event.state !== 'draft' || !event.confirmation || !event.registrationUrl) stale();
              await checkSlot(
                tx,
                event.venueId,
                event.startsAt,
                event.endsAt,
                event.id,
                event.capacity,
              );
              update.state = 'published';
              break;
            case 'cancel':
              update.state = 'cancelled';
              update.outreach = event.outreach || event.state === 'published';
              break;
            case 'postpone': {
              const startsAt = new Date(data.start),
                endsAt = new Date(data.end);
              if (startsAt <= event.startsAt) invalid('Select a later start.');
              const capacity = await checkSlot(tx, data.venueId, startsAt, endsAt, event.id);
              Object.assign(update, {
                startsAt,
                endsAt,
                venueId: data.venueId,
                state: 'draft',
                confirmation: null,
                registrationUrl: null,
                registrationOpensAt: null,
                registrationClosesAt: null,
                capacity,
                outreach: event.outreach || event.state === 'published',
              });
              break;
            }
          }
        }
        const saved = await tx.event.update({ where: { id: event.id }, data: update });
        if (data.action === 'cancel' || data.action === 'postpone') {
          await tx.attendanceSession.updateMany({
            where: { eventId: event.id },
            data: { isOpen: false },
          });
          await tx.eventGuest.updateMany({
            where: { eventId: event.id },
            data: { passIssued: null, passHash: null, passExpires: null },
          });
          await tx.attendanceRoster.updateMany({
            where: { eventId: event.id },
            data: { identities: [], revision: { increment: 1 } },
          });
          await queueChange(tx, event, saved);
        }
        return audit(event.id, {
          revision: saved.revision,
          ...('reason' in data ? { reason: data.reason } : {}),
          ...('reference' in data ? { reference: data.reference } : {}),
        });
      },
      { timeout: 15000 },
    );
    if (data.action === 'postpone' || data.action === 'cancel')
      await deliverChanges(this.db, this.mail, result.id).catch(() =>
        Logger.error('Event delivery pending retry.'),
      );
    return result;
  }
}
