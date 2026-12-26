import { ForbiddenException, ConflictException } from '@nestjs/common';
import { CurrentUser } from '@csi/shared';
import { AuthorityService } from '../../../../../apps/api/src/modules/admin/authority.service.js';
const id = '33333333-3333-4333-8333-333333333333';
const actor = { id: '22222222-2222-4222-8222-222222222222', roles: ['vp'] } as CurrentUser;
const change = { kind: 'rule', subject: id, permission: 'self.idcard', value: 'deny' };
const batch = { version: 0, reason: 'Local access test', changes: [change] };
function fixture() {
  const tx = {
    $executeRaw: jest.fn(),
    roleAssignment: { findFirst: jest.fn().mockResolvedValue({ id: 'valid' }) },
    user: { findFirst: jest.fn().mockResolvedValue({ name: 'Test', roleAssignments: [] }) },
    accessRevision: { findFirst: jest.fn(), create: jest.fn().mockResolvedValue({ version: 1 }) },
    auditLog: { create: jest.fn() },
  };
  const api = new AuthorityService({
    $transaction: (run: (client: typeof tx) => unknown) => run(tx),
  } as never);
  return { api, tx };
}
describe('Individual roster access', () => {
  it.each(['vp', 'president'])(
    'allows %s to preview and confirm individual rules',
    async (role) => {
      const { api, tx } = fixture();
      const scope = { actor: { ...actor, roles: [role] } as CurrentUser, id };
      const result = await api.batch(actor.id, batch, undefined, scope);
      expect(result).not.toHaveProperty('policy');
      expect(tx.accessRevision.create).not.toHaveBeenCalled();
      if (!('digest' in result)) throw Error('Expected preview');
      await expect(api.batch(actor.id, batch, 'stale', scope)).rejects.toThrow(ConflictException);
      await api.batch(actor.id, batch, result.digest, scope);
      expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
      expect(tx.accessRevision.create.mock.calls[0][0].data.policy.rules).toEqual([
        { subject: id, permission: 'self.idcard', allow: false },
      ]);
    },
  );
  it('rejects global edits, mixed batches, other targets, VP promotion and unrelated appointments', async () => {
    const { api, tx } = fixture();
    for (const changes of [
      [{ ...change, subject: 'member' }],
      [change, { ...change, subject: 'vp' }],
      [{ ...change, subject: actor.id }],
      [{ kind: 'restore', version: 0 }],
      [{ kind: 'end', id }],
      [
        {
          kind: 'appoint',
          role: 'vp',
          userId: id,
          start: '2026-01-01T00:00:00Z',
          end: '2029-01-01T00:00:00Z',
        },
      ],
    ]) {
      await expect(
        api.batch(actor.id, { ...batch, changes }, undefined, { actor, id }),
      ).rejects.toThrow(ForbiddenException);
    }
    expect(tx.accessRevision.create).not.toHaveBeenCalled();
  });
  it('protects self, leadership and expired appointments', async () => {
    const { api, tx } = fixture();
    await expect(api.person(actor, actor.id)).rejects.toThrow(ForbiddenException);
    for (const code of ['vp', 'president']) {
      tx.user.findFirst.mockResolvedValueOnce({ roleAssignments: [{ role: { code } }] });
      await expect(api.batch(actor.id, batch, undefined, { actor, id })).rejects.toThrow(
        ForbiddenException,
      );
    }
    tx.roleAssignment.findFirst.mockResolvedValue(null);
    await expect(api.batch(actor.id, batch, undefined, { actor, id })).rejects.toThrow(
      ForbiddenException,
    );
  });
});
