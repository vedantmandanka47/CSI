import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AttendanceStatus, PermissionCode, RoleCode, effectiveAccess } from '@csi/shared';
import { currentPolicy } from '../../common/utils/account-access.js';
import { hashToken } from '../../common/crypto/tokens.js';

type Tx = Prisma.TransactionClient;
export function rank(roles: string[]) {
  if (roles.some((r) => r === 'president' || r === 'vp')) return 3;
  if (roles.some((r) => r === 'treasurer' || r === 'core')) return 2;
  return roles.some((r) => r === 'committee' || r === 'subcore') ? 1 : 0;
}
export function canMark(actor: number, subject: number, self: boolean, review = false) {
  return !self && actor >= (review ? 2 : 1) && (actor === 3 || actor > subject);
}
export function denied(): never {
  throw new ForbiddenException('This attendance action is outside your current appointment.');
}
export async function person(tx: Tx, id: string, at = new Date()) {
  const p = await tx.user.findUnique({
    where: { id },
    select: {
      email: true,
      applicant: true,
      status: true,
      membershipExpiresAt: true,
      enrollmentNo: true,
      roleAssignments: {
        where: { termStart: { lte: at }, OR: [{ termEnd: null }, { termEnd: { gt: at } }] },
        select: {
          committeeId: true,
          role: { select: { code: true } },
          committee: { select: { code: true } },
        },
      },
    },
  });
  if (!p || p.status !== 'active' || p.applicant) denied();
  const expired = !!p.membershipExpiresAt && p.membershipExpiresAt <= at;
  const roles = p.roleAssignments
    .map((a) => a.role.code as RoleCode)
    .filter((role) => !expired || role === 'mentor');
  return { ...p, roles, rank: rank(roles), expired };
}
export type Identity = { email?: string; enrollment?: string };
export const fingerprint = (event: string, value: string) =>
  hashToken(event + '|' + value.trim().toLowerCase());
export function matches(list: Identity[], event: string, email: string, enrollment: string | null) {
  const mail = fingerprint(event, email),
    number = enrollment && fingerprint(event, enrollment);
  return list.some(
    (row) =>
      (row.email || row.enrollment) &&
      (!row.email || row.email === mail) &&
      (!row.enrollment || row.enrollment === number),
  );
}
@Injectable()
export class AttendanceRules {
  async authorize(
    tx: Tx,
    sessionId: string,
    actorId: string,
    subjectId: string,
    guest = false,
    review = false,
    captured?: Date,
  ) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
    const session = await tx.attendanceSession.findUnique({
      where: { id: sessionId },
      include: { event: { include: { attendanceRoster: true } } },
    });
    if (!session) throw new NotFoundException();
    const { event } = session;
    if (['draft', 'cancelled'].includes(event.state) || (!review && !session.isOpen))
      throw new BadRequestException('Event or attendance session unavailable.');
    const actor = await person(tx, actorId),
      policy = await currentPolicy(tx);
    if (!effectiveAccess(actor.roles, actorId, policy).includes(PermissionCode.ATTENDANCE_TAKE))
      denied();
    if (
      !review &&
      ((guest && policy.attendance?.guestPasses === false) ||
        (captured && policy.attendance?.offlineSync === false))
    )
      denied();
    const attendee = guest ? null : await person(tx, subjectId);
    if (
      attendee?.expired ||
      !canMark(actor.rank, attendee?.rank ?? 0, actorId === subjectId, review)
    )
      denied();
    if (captured && !review) {
      const earlier = await person(tx, actorId, captured),
        target = guest ? null : await person(tx, subjectId, captured);
      if (target?.expired || !canMark(earlier.rank, target?.rank ?? 0, actorId === subjectId))
        denied();
    }
    const visitor = guest
      ? await tx.eventGuest.findFirst({ where: { id: subjectId, eventId: event.id } })
      : null;
    if (guest) {
      if (!visitor || !['all', 'participants'].includes(session.audience)) denied();
      if (await tx.user.findUnique({ where: { email: visitor.email }, select: { id: true } }))
        throw new BadRequestException('Use the member pass for this address.');
    }
    const email = attendee?.email ?? visitor!.email;
    if (
      !review &&
      event.checkIn === 'list' &&
      !matches(
        (event.attendanceRoster?.identities ?? []) as Identity[],
        event.id,
        email,
        attendee?.enrollmentNo ?? null,
      )
    )
      return AttendanceStatus.FLAGGED_CONFLICT;
    return AttendanceStatus.VERIFIED;
  }
}
