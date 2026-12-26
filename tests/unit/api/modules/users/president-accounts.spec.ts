import { ForbiddenException, ConflictException } from '@nestjs/common';
import { CurrentUser } from '@csi/shared';
import { PresidentAccountsController } from '../../../../../apps/api/src/modules/users/president-accounts.controller.js';

const actor = { id: 'president', roles: ['president'] } as CurrentUser;
const confirmation = { email: 'demo@example.test', reason: 'Demo cleanup' };
function fixture() {
  const tx = {
    $executeRaw: jest.fn(),
    roleAssignment: { findFirst: jest.fn().mockResolvedValue({ id: 'current' }) },
    user: {
      findUnique: jest.fn().mockResolvedValue({ email: confirmation.email, roleAssignments: [] }),
      findMany: jest
        .fn()
        .mockResolvedValue([
          {
            name: '=demo',
            email: confirmation.email,
            status: 'active',
            roleAssignments: [],
            passwordHash: 'excluded',
          },
        ]),
    },
    membershipApplication: { findFirst: jest.fn().mockResolvedValue({ id: 'held' }) },
    auditLog: { create: jest.fn() },
  };
  const api = new PresidentAccountsController(
    { $transaction: (callback: (client: typeof tx) => unknown) => callback(tx) } as never,
    {} as never,
  );
  return { tx, api };
}
describe('President directory', () => {
  it('blocks delegated permission and stale appointments', async () => {
    const { api, tx } = fixture();
    await expect(api.download({ ...actor, roles: ['vp'] })).rejects.toThrow(ForbiddenException);
    tx.roleAssignment.findFirst.mockResolvedValue(null);
    await expect(api.download(actor)).rejects.toThrow(ForbiddenException);
    expect(tx.user.findMany).not.toHaveBeenCalled();
  });
  it('protects the president, requires confirmation and honors payment holds', async () => {
    const { api, tx } = fixture();
    await expect(api.remove(actor, actor.id, confirmation)).rejects.toThrow(ForbiddenException);
    await expect(
      api.remove(actor, 'other', { ...confirmation, email: 'wrong@example.test' }),
    ).rejects.toThrow(ConflictException);
    await expect(api.remove(actor, 'other', confirmation)).rejects.toThrow(ConflictException);
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });
  it('exports all members with safe cells and no credential fields', async () => {
    const { api, tx } = fixture();
    const file = await api.download(actor);
    let text = '';
    for await (const part of file.getStream()) text += part.toString();
    expect(text).toContain("'=demo");
    expect(text).not.toContain('excluded');
    expect(tx.user.findMany.mock.calls[0][0].where.applicant).toBe(false);
    expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
