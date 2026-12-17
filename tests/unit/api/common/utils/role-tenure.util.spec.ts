import { RoleCode } from '@csi/shared';
import {
  buildActiveRoleAssignmentWhere,
  extractActiveRoleCodes,
  getActiveRoles,
  isRoleAssignmentActive,
} from '../../../../../apps/api/src/common/utils/role-tenure.util.js';
import type { PrismaService } from '../../../../../apps/api/src/infra/prisma/prisma.service.js';

describe('Role Tenure Utility (TASK-059 / F46)', () => {
  const now = new Date('2026-06-15T12:00:00.000Z');
  const past = new Date('2025-06-01T00:00:00.000Z');
  const expired = new Date('2026-01-01T00:00:00.000Z');
  const future = new Date('2027-01-01T00:00:00.000Z');

  it('excludes expired roles (termEnd < now) and future roles (termStart > now)', () => {
    expect(isRoleAssignmentActive({ termStart: past, termEnd: future }, now)).toBe(true);
    expect(isRoleAssignmentActive({ termStart: past, termEnd: null }, now)).toBe(true);
    expect(isRoleAssignmentActive({ termStart: past, termEnd: expired }, now)).toBe(false);
    expect(isRoleAssignmentActive({ termStart: future, termEnd: null }, now)).toBe(false);
  });

  it('extracts only active deduplicated role codes and handles fallbackToMember / ensureMember', () => {
    const assignments = [
      { termStart: past, termEnd: expired, role: { code: RoleCode.ADMIN } },
      { termStart: future, termEnd: null, role: { code: RoleCode.PRESIDENT } },
      { termStart: past, termEnd: future, role: { code: RoleCode.CORE } },
      { termStart: past, termEnd: null, role: { code: RoleCode.CORE } },
    ];

    expect(extractActiveRoleCodes(assignments, now)).toEqual([RoleCode.CORE]);
    expect(extractActiveRoleCodes(assignments, now, { ensureMember: true })).toEqual([
      RoleCode.CORE,
      RoleCode.MEMBER,
    ]);
    expect(extractActiveRoleCodes([], now, { fallbackToMember: true })).toEqual([RoleCode.MEMBER]);
  });

  it('getActiveRoles queries Prisma with canonical termStart/termEnd filters', async () => {
    const mockFindMany = jest.fn().mockResolvedValue([
      { termStart: past, termEnd: future, role: { code: RoleCode.SUBCORE } },
    ]);
    const mockPrisma = {
      roleAssignment: { findMany: mockFindMany },
    } as unknown as PrismaService;

    const roles = await getActiveRoles(mockPrisma, 'user-1', now);

    expect(mockFindMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        ...buildActiveRoleAssignmentWhere(now),
      },
      include: { role: true },
    });
    expect(roles).toEqual([RoleCode.SUBCORE]);
  });
});
