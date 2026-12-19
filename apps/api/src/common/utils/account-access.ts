import { accessPolicySchema, defaultAccess } from '@csi/shared';
import type { PrismaService } from '../../infra/prisma/prisma.service.js';

export async function currentPolicy(db: Pick<PrismaService, 'accessRevision'>) {
  const row = await db.accessRevision.findFirst({
    orderBy: { version: 'desc' },
    select: { policy: true },
  });
  return row ? accessPolicySchema.parse(row.policy) : defaultAccess;
}

export function needsSecondFactor(roles: readonly string[]) {
  return roles.some((role) => ['president', 'vp', 'treasurer'].includes(role));
}
