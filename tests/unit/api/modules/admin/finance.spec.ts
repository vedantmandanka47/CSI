import { reconcile, type Item } from '../../../../../apps/api/src/modules/admin/finance-ledger.js';
import { table } from '../../../../../apps/api/src/modules/admin/finance-report.js';
const now = new Date('2026-07-01T00:00:00Z');
const item = (id: string, kind: string, paise: number, originalId: string | null = null): Item => ({
  id,
  kind,
  paise,
  originalId,
  description: 'Branch',
  actor: 'actor',
  state: 'approved',
  decision: null,
  eventId: 'event',
  mime: null,
  createdAt: now,
  decidedAt: now,
  reviewer: 'reviewer',
  overrun: null,
});
describe('Branch reconciliation', () => {
  it('counts fee approvals only and preserves reserves across a close', () => {
    const fees = ['paid', 'refund_due', 'approved', 'refunded', 'awaiting_payment'].map(
      (status) => ({
        id: status,
        status,
        paise: 1234,
        createdAt: now,
        decidedAt: now,
        refundedAt: now,
      }),
    );
    const { statement } = reconcile([], fees, [], 0, 0);
    expect(statement).toMatchObject({
      membership: 1234,
      available: 1234,
      reserved: 2468,
      refunded: 1234,
    });
    expect(reconcile([], fees, [], statement.available, +now).statement).toMatchObject({
      available: 1234,
      membership: 0,
      reserved: 2468,
      refunded: 0,
    });
    expect(reconcile([], fees, [], 0, +now).statement.available).toBe(0);
  });
  it('keeps sponsor promises separate from receipts and adjustments', () => {
    const l = reconcile(
      [
        item('p', 'pledge', 3000),
        item('r', 'receipt', 2000, 'p'),
        item('a', 'adjustment', -100, 'r'),
        item('b', 'adjustment', 200, 'p'),
      ],
      [],
      [],
      0,
      0,
    );
    expect(l.statement).toMatchObject({
      available: 1900,
      received: 2000,
      pledged: 3200,
      adjustments: -100,
    });
    expect(l.paid.get('p')).toBe(1900);
    expect(table(l.statement)).toContainEqual(['Available balance', 19]);
  });
  it('replaces budget limits and never spends pending or rejected requests', () => {
    const l = reconcile(
      [
        item('v1', 'budget', 500),
        item('v2', 'budget', 700, 'v1'),
        item('e', 'expense', 301),
        { ...item('r', 'expense', 500), state: 'rejected' },
        { ...item('o', 'expense', 700), state: 'overrun' },
        item('a', 'adjustment', -50, 'e'),
      ],
      [],
      [],
      1000,
      0,
    );
    expect(l.budgets.get('event')?.paise).toBe(700);
    expect(l.spending.get('event')).toBe(251);
    expect(l.statement.available).toBe(749);
  });
});
