import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  CurrentUser,
  accessBatchSchema,
  accessPolicySchema,
  defaultAccess,
  transferSchema,
  effectiveAccess,
  RoleCode,
} from '@csi/shared';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { createHash } from 'node:crypto';

type Tx = Prisma.TransactionClient;
const invalid = (message: string): never => {
  throw new BadRequestException(message);
};
const current = (now: Date) => ({
  termStart: { lte: now },
  OR: [{ termEnd: null }, { termEnd: { gt: now } }],
});
const latest = (tx: Tx) => tx.accessRevision.findFirst({ orderBy: { version: 'desc' } });
const policyOf = (value: unknown) => accessPolicySchema.parse(value ?? defaultAccess);

export async function lock(tx: Tx, actor: string, emergency = false) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
  const role = await tx.roleAssignment.findFirst({
    where: {
      userId: actor,
      user: {
        status: 'active',
        applicant: false,
        OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: new Date() } }],
      },
      role: { code: emergency ? 'vp' : 'president' },
      ...current(new Date()),
    },
  });
  if (!role) throw new ForbiddenException('Your appointment is no longer active.');
}

type Scope = { actor: CurrentUser; id: string };
async function personScope(tx: Tx, actor: string, scope: Scope) {
  const { id } = scope;
  const deputy = !scope.actor.roles.includes('president');
  if (scope.actor.id !== actor || id === actor || (deputy && !scope.actor.roles.includes('vp')))
    throw new ForbiddenException();
  await lock(tx, actor, deputy);
  const now = new Date();
  const target = await tx.user.findFirst({
    where: { id, status: 'active', applicant: false },
    select: {
      membershipExpiresAt: true,
      roleAssignments: {
        where: { OR: [{ termEnd: null }, { termEnd: { gt: now } }] },
        select: {
          id: true,
          role: { select: { code: true } },
          committeeId: true,
          termStart: true,
          termEnd: true,
        },
      },
    },
  });
  if (!target) throw new BadRequestException('Choose an active member.');
  const assignments = target.roleAssignments;
  const protectedOffice = assignments.some(
    (a) => a.role.code === 'president' || (deputy && a.role.code === 'vp'),
  );
  return { deputy, assignments, protectedOffice, expiry: target.membershipExpiresAt };
}

async function record(
  tx: Tx,
  actor: string,
  reason: string,
  changes: Prisma.InputJsonValue,
  policy: Prisma.InputJsonValue,
) {
  const revision = await tx.accessRevision.create({
    data: { actorId: actor, reason, changes, policy },
  });
  await tx.auditLog.create({
    data: {
      action: 'ACCESS_REVISION',
      actorId: actor,
      targetType: 'access_revisions',
      afterJson: { version: revision.version },
    },
  });
  return { version: revision.version };
}

@Injectable()
export class AuthorityService {
  constructor(private db: PrismaService) {}
  async read() {
    return this.db.$transaction(
      async (tx) => {
        const latestRecord = await latest(tx);
        const policy = policyOf(latestRecord?.policy);
        const people = await tx.user.findMany({
          where: { applicant: false, status: { in: ['active', 'inactive'] } },
          orderBy: { name: 'asc' },
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
            roleAssignments: {
              where: { OR: [{ termEnd: null }, { termEnd: { gt: new Date() } }] },
              select: {
                id: true,
                role: { select: { code: true } },
                committeeId: true,
                termStart: true,
                termEnd: true,
              },
            },
          },
        });
        const committees = await tx.committee.findMany({ orderBy: { name: 'asc' } });
        const history = await tx.accessRevision.findMany({
          orderBy: { version: 'desc' },
          select: { version: true, actorId: true, reason: true, changes: true, createdAt: true },
        });
        return {
          policy,
          version: latestRecord?.version ?? 0,
          committees,
          history,
          people: people.map((p) => {
            const roles = p.roleAssignments
              .filter((a) => a.termStart <= new Date() && a.role.code !== 'admin')
              .map((a) => a.role.code as RoleCode);
            return {
              ...p,
              permissions:
                p.status === 'active'
                  ? effectiveAccess(roles.length ? roles : [RoleCode.MEMBER], p.id, policy)
                  : [],
            };
          }),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async person(actor: CurrentUser, id: string) {
    return this.db.$transaction(async (tx) => {
      const { deputy, assignments, protectedOffice, expiry } = await personScope(tx, actor.id, {
        actor,
        id,
      });
      const revision = await latest(tx);
      const policy = policyOf(revision?.policy);
      const now = new Date();
      const roles = assignments
        .filter(
          (a) =>
            a.termStart <= now &&
            a.role.code !== 'admin' &&
            (!expiry || expiry > now || a.role.code === 'mentor'),
        )
        .map((a) => a.role.code as RoleCode);
      if (!roles.length && !expiry) roles.push(RoleCode.MEMBER);
      return {
        deputy,
        protectedOffice,
        assignments,
        version: revision?.version ?? 0,
        committees: await tx.committee.findMany({
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        }),
        rules: policy.rules.filter((r) => r.subject === id),
        permissions: effectiveAccess(roles, id, policy),
      };
    });
  }

  async batch(actor: string, raw: unknown, confirm?: string, scope?: Scope) {
    const { changes, version, reason } = accessBatchSchema.parse(raw);
    return this.db.$transaction(
      async (tx) => {
        if (scope) {
          const { deputy, assignments, protectedOffice } = await personScope(tx, actor, scope);
          const change = changes[0];
          if (
            protectedOffice ||
            changes.length !== 1 ||
            !change ||
            !(
              (change.kind === 'appoint' &&
                change.userId === scope.id &&
                (!deputy || change.role !== 'vp')) ||
              (change.kind === 'end' &&
                assignments.some((a) => a.id === change.id && a.role.code !== 'admin')) ||
              (change.kind === 'rule' && change.subject === scope.id)
            )
          )
            throw new ForbiddenException(
              'Only individual appointments and access rules can be changed here.',
            );
        } else await lock(tx, actor);
        const previous = await latest(tx);
        if ((previous?.version ?? 0) !== version)
          throw new ConflictException('Settings changed. Refresh and preview again.');
        let policy = policyOf(previous?.policy);
        const descriptions: string[] = [];
        const pending: (() => Promise<unknown>)[] = [];
        const keys = new Set<string>();
        const unique = (key: string) => {
          if (keys.has(key)) invalid('Duplicate change in batch.');
          keys.add(key);
        };
        const getPerson = async (id: string) => {
          const p = await tx.user.findFirst({ where: { id, status: 'active', applicant: false } });
          if (!p) throw new BadRequestException('Select an active account.');
          return p;
        };
        for (const item of changes) {
          switch (item.kind) {
            case 'restore': {
              if (changes.length !== 1) invalid('Restore a policy separately.');
              const target =
                item.version === 0
                  ? null
                  : await tx.accessRevision.findUnique({ where: { version: item.version } });
              if (item.version !== 0 && !target) invalid('Unknown revision.');
              policy = policyOf(target?.policy);
              descriptions.push(
                'Restore rules, membership options and committee switches from revision ' +
                  item.version +
                  '. Appointments and names stay unchanged.',
              );
              break;
            }
            case 'certificates': {
              unique('certificates');
              policy.certificates = {
                uploads: item.uploads,
                delivery: item.delivery,
                maxMB: item.maxMB,
              };
              descriptions.push(
                'Certificate uploads ' +
                  (item.uploads ? 'on' : 'off') +
                  ', email delivery ' +
                  (item.delivery ? 'on' : 'off') +
                  ', limit ' +
                  item.maxMB +
                  ' MB.',
              );
              break;
            }
            case 'documents': {
              unique('documents');
              policy.documents = { days: item.days, photos: item.photos, artwork: item.artwork };
              descriptions.push(
                'New Motion files expire after ' +
                  item.days +
                  ' days. Photo sharing ' +
                  (item.photos ? 'on' : 'off') +
                  ', public artwork ' +
                  (item.artwork ? 'on' : 'off') +
                  '.',
              );
              break;
            }
            case 'achievements': {
              unique('achievements');
              policy.achievements = { dashboard: item.dashboard, corrections: item.corrections };
              descriptions.push(
                'Dashboard reports ' +
                  (item.dashboard ? 'on' : 'off') +
                  ', check-in corrections ' +
                  (item.corrections ? 'on' : 'off') +
                  '.',
              );
              break;
            }
            case 'attendance': {
              unique('attendance');
              const { guestPasses, offlineSync, imports, exports } = item;
              policy.attendance = { guestPasses, offlineSync, imports, exports };
              descriptions.push(
                'Guest passes ' +
                  (guestPasses ? 'on' : 'off') +
                  ', offline sync ' +
                  (offlineSync ? 'on' : 'off') +
                  ', registration imports ' +
                  (imports ? 'on' : 'off') +
                  ', attendee exports ' +
                  (exports ? 'on' : 'off') +
                  '.',
              );
              break;
            }
            case 'finance': {
              unique('finance');
              policy.carryForward = item.carryForward;
              descriptions.push(
                item.carryForward
                  ? 'Carry the closing balance into the next period.'
                  : 'Start the next period at zero. Keep the closing statement.',
              );
              break;
            }
            case 'work': {
              unique('work:' + item.id);
              const c = await tx.committee.findUnique({ where: { id: item.id } });
              if (!c) throw new BadRequestException('Unknown committee.');
              const { id, fileRequired, guides, templates, reminders, maxMB } = item;
              policy.work = [
                ...(policy.work ?? []).filter((r) => r.id !== id),
                { id, fileRequired, guides, templates, reminders, maxMB },
              ];
              descriptions.push(
                c.name +
                  ' · ' +
                  (fileRequired ? 'File required' : 'Text submissions allowed') +
                  ' · ' +
                  maxMB +
                  ' MB · Guides ' +
                  (guides ? 'on' : 'off') +
                  ' · Templates ' +
                  (templates ? 'on' : 'off') +
                  ' · Overdue reminders ' +
                  (reminders ? 'on' : 'off'),
              );
              break;
            }
            case 'lifecycle': {
              unique('lifecycle');
              const { reminders, attachmentMB, auditMonth, backupHour } = item;
              if (new Set(reminders).size !== reminders.length)
                invalid('Use distinct reminder days.');
              policy.lifecycle = { reminders, attachmentMB, auditMonth, backupHour };
              descriptions.push(
                'Reminder days ' +
                  reminders.join(', ') +
                  ', attachment limit ' +
                  attachmentMB +
                  ' MB, audit link ' +
                  (auditMonth ? 'one month' : 'off') +
                  ', daily backup hour ' +
                  backupHour +
                  ' IST',
              );
              break;
            }
            case 'communications': {
              unique('communications');
              const { vpPublish, email, feed, renewals } = item;
              policy.communications = { vpPublish, email, feed, renewals };
              descriptions.push(
                'VP publishing ' +
                  (vpPublish ? 'on' : 'off') +
                  ', renewal requests ' +
                  (renewals ? 'on' : 'off') +
                  ', default announcement email ' +
                  (email ? 'on' : 'off') +
                  ', default dashboard notices ' +
                  (feed ? 'on' : 'off'),
              );
              break;
            }
            case 'membership': {
              unique('membership');
              policy.membership = { methods: item.methods, invites: item.invites };
              descriptions.push(
                'New membership payments · ' +
                  item.methods +
                  ' · manual registration ' +
                  (item.invites ? 'on' : 'off'),
              );
              break;
            }
            case 'rule': {
              const { subject, permission, value } = item;
              unique(subject + ':' + permission);
              const person = subject.includes('-') ? await getPerson(subject) : null;
              policy.rules = policy.rules.filter(
                (r) => r.subject !== subject || r.permission !== permission,
              );
              if (value !== 'inherit')
                policy.rules.push({ subject, permission, allow: value === 'allow' });
              descriptions.push((person?.name ?? subject) + ' · ' + permission + ' → ' + value);
              break;
            }
            case 'toggle': {
              const committee = await tx.committee.findUnique({ where: { id: item.id } });
              if (!committee) throw new BadRequestException('Unknown committee.');
              unique(item.setting + item.id);
              policy[item.setting] = policy[item.setting].filter((id) => id !== item.id);
              if (item.disabled) policy[item.setting].push(item.id);
              descriptions.push(
                committee.name +
                  ' · ' +
                  (item.setting === 'uploadsOff' ? 'uploads' : 'workspace') +
                  (item.disabled ? ' disabled' : ' enabled'),
              );
              break;
            }
            case 'committee': {
              const { code, name, description } = item;
              unique('committee:' + code);
              const prior = await tx.committee.findUnique({ where: { code } });
              descriptions.push(
                (prior?.name ?? 'New committee') + ' → ' + name + ' (' + code + ')',
              );
              pending.push(() =>
                tx.committee.upsert({
                  where: { code },
                  create: { code, name, description },
                  update: { name, description },
                }),
              );
              break;
            }
            case 'appoint': {
              const { role, userId, committeeId } = item;
              unique([role, userId, committeeId].join(':'));
              const person = await getPerson(userId);
              const scoped = role === 'core' || role === 'subcore';
              if (scoped !== Boolean(committeeId))
                invalid('Only Heads and Executives require a committee.');
              const team = committeeId
                ? await tx.committee.findUnique({ where: { id: committeeId } })
                : null;
              if (committeeId && !team) invalid('Unknown committee.');
              const termStart = new Date(item.start),
                termEnd = new Date(item.end);
              if (termEnd <= termStart || termEnd <= new Date())
                invalid('End must follow start and be in the future.');
              const position = await tx.role.findUnique({ where: { code: role } });
              if (!position) throw new BadRequestException('Missing role. Run the role seed.');
              const target = { userId, roleId: position.id, committeeId: committeeId ?? null };
              if (
                await tx.roleAssignment.findFirst({
                  where: {
                    ...target,
                    termStart: { lt: termEnd },
                    OR: [{ termEnd: null }, { termEnd: { gt: termStart } }],
                  },
                })
              )
                invalid('Overlapping appointment for ' + person.name);
              descriptions.push(
                person.name +
                  ' → ' +
                  role +
                  ' ' +
                  (team?.name ?? '') +
                  ' · ' +
                  item.start +
                  ' to ' +
                  item.end,
              );
              pending.push(() =>
                tx.roleAssignment.create({ data: { ...target, termStart, termEnd } }),
              );
              break;
            }
            case 'end': {
              unique(item.id);
              const assignment = await tx.roleAssignment.findUnique({
                where: { id: item.id },
                include: { user: true, role: true, committee: true },
              });
              if (
                !assignment ||
                ['member', 'president'].includes(assignment.role.code) ||
                (assignment.termEnd && assignment.termEnd <= new Date())
              )
                throw new BadRequestException(
                  'Choose a current or future committee or officer appointment.',
                );
              descriptions.push(
                'End ' +
                  assignment.user.name +
                  ' · ' +
                  assignment.role.code +
                  ' ' +
                  (assignment.committee?.name ?? ''),
              );
              pending.push(() =>
                assignment.termStart > new Date()
                  ? tx.roleAssignment.delete({ where: { id: item.id } })
                  : tx.roleAssignment.update({
                      where: { id: item.id },
                      data: { termEnd: new Date() },
                    }),
              );
            }
          }
        }
        accessPolicySchema.parse(policy);
        const digest = createHash('sha256')
          .update(JSON.stringify({ actor, changes, version, reason, descriptions, policy }))
          .digest('hex');
        if (confirm === undefined)
          return scope ? { descriptions, digest } : { descriptions, digest, policy };
        if (confirm !== digest) throw new ConflictException('Preview has changed.');
        for (const write of pending) await write();
        return record(tx, actor, reason, changes, policy);
      },
      { timeout: 15000 },
    );
  }

  async transfer(actor: string, raw: unknown, emergency: boolean) {
    const { userId, end, reason } = transferSchema.parse(raw);
    if (actor === userId) invalid('You cannot appoint yourself.');
    return this.db.$transaction(async (tx) => {
      await lock(tx, actor, emergency);
      await transferOffice(tx, actor, userId, end, reason, emergency);
      return { message: 'Presidency transferred. The incoming President must sign in again.' };
    });
  }
}

export async function transferOffice(
  tx: Tx,
  actor: string,
  userId: string,
  end: string,
  reason: string,
  emergency: boolean,
) {
  if (actor === userId) invalid('You cannot appoint yourself.');
  const now = new Date(),
    termEnd = new Date(end);
  if (termEnd <= now) invalid('Select a future tenure end.');
  const recipient = await tx.user.findFirst({
    where: {
      id: userId,
      OR: [{ membershipExpiresAt: null }, { membershipExpiresAt: { gt: now } }],
      status: 'active',
      applicant: false,
      roleAssignments: { some: { role: { code: 'member' }, ...current(now) } },
    },
  });
  if (!recipient) invalid('Successor must be an active member.');
  const role = await tx.role.findUniqueOrThrow({ where: { code: 'president' } });
  const outgoing = await tx.roleAssignment.findFirst({
    where: { roleId: role.id, ...current(now) },
  });
  if (outgoing?.userId === userId) invalid('Choose a different President.');
  if (await tx.roleAssignment.findFirst({ where: { roleId: role.id, termStart: { gt: now } } }))
    invalid('Resolve scheduled presidency first.');
  const former = await tx.roleAssignment.findMany({
    where: {
      ...current(now),
      role: { code: { in: emergency ? ['president'] : ['president', 'vp'] } },
    },
    select: { userId: true },
  });
  const officers = [...new Set(former.map((a) => a.userId))].filter((id) => id !== userId);
  const mentors = await tx.roleAssignment.findMany({
    where: { role: { code: { in: ['mentor', 'admin'] } }, ...current(now) },
    select: { userId: true },
  });
  await tx.roleAssignment.updateMany({
    where: { role: { code: { in: ['mentor', 'admin'] } }, ...current(now) },
    data: { termEnd: now },
  });
  await tx.roleAssignment.updateMany({
    where: { userId: { in: officers }, role: { code: { not: 'member' } }, ...current(now) },
    data: { termEnd: now },
  });
  if (officers.length) {
    const mentor = await tx.role.findUniqueOrThrow({ where: { code: 'mentor' } });
    await tx.roleAssignment.createMany({
      data: officers.map((userId) => ({ userId, roleId: mentor.id, termStart: now, termEnd })),
    });
  }
  await tx.roleAssignment.updateMany({
    where: { userId, role: { code: 'vp' }, ...current(now) },
    data: { termEnd: now },
  });
  await tx.roleAssignment.create({
    data: { userId, roleId: role.id, termStart: now, termEnd },
  });
  await tx.session.updateMany({
    where: {
      userId: { in: [userId, ...officers, ...mentors.map((m) => m.userId)] },
      revokedAt: null,
    },
    data: { revokedAt: now },
  });
  const previous = await latest(tx);
  await record(
    tx,
    actor,
    reason,
    [{ kind: 'handover', userId, emergency, end }],
    policyOf(previous?.policy),
  );

  return officers;
}
