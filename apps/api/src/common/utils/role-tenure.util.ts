import { RoleCode } from '@csi/shared';
import type { PrismaService } from '../../infra/prisma/prisma.service.js';

export interface TenureAssignment {
  termStart?: Date | null;
  termEnd?: Date | null;
  role: { code: string };
}

/**
 * Builds the canonical Prisma `where` clause for active role assignments at `at`
 * (`termStart <= at` AND (`termEnd IS NULL` OR `termEnd >= at`)).
 */
export function buildActiveRoleAssignmentWhere(at: Date = new Date()) {
  return {
    termStart: { lte: at },
    OR: [{ termEnd: null }, { termEnd: { gte: at } }],
  };
}

/**
 * Checks whether a role assignment is currently active at `at`.
 * Filters by both `termStart` and `termEnd` (TASK-059 / F46).
 */
export function isRoleAssignmentActive(
  assignment: { termStart?: Date | null; termEnd?: Date | null },
  at: Date = new Date(),
): boolean {
  const started = !assignment.termStart || assignment.termStart <= at;
  const notEnded = !assignment.termEnd || assignment.termEnd >= at;
  return started && notEnded;
}

/**
 * Extracts deduplicated active role codes from role assignments at `at`.
 */
export function extractActiveRoleCodes(
  assignments: ReadonlyArray<TenureAssignment>,
  at: Date = new Date(),
  options: { fallbackToMember?: boolean; ensureMember?: boolean } = {},
): string[] {
  const active = Array.from(
    new Set(
      assignments
        .filter((ra) => isRoleAssignmentActive(ra, at))
        .map((ra) => ra.role.code),
    ),
  );

  if (options.ensureMember && !active.includes(RoleCode.MEMBER)) {
    active.push(RoleCode.MEMBER);
  } else if (options.fallbackToMember && active.length === 0) {
    return [RoleCode.MEMBER];
  }

  return active;
}

/**
 * Queries and returns active role codes for `userId` at `date` (default: now).
 */
export async function getActiveRoles(
  prisma: PrismaService,
  userId: string,
  date: Date = new Date(),
): Promise<RoleCode[]> {
  const assignments = await prisma.roleAssignment.findMany({
    where: {
      userId,
      ...buildActiveRoleAssignmentWhere(date),
    },
    include: { role: true },
  });

  return extractActiveRoleCodes(assignments, date, {
    fallbackToMember: true,
  }) as RoleCode[];
}
