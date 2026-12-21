import { FinanceEntry, Prisma } from '@prisma/client';
import { currentPolicy } from '../../common/utils/account-access.js';

export type Item = Omit<FinanceEntry, 'receipt'>;
type Fee = {
  id: string;
  paise: number;
  status: string;
  decidedAt: Date | null;
  refundedAt: Date | null;
  createdAt: Date;
};
export type Row = {
  id: string;
  kind: string;
  description: string;
  event: string;
  originalId: string;
  paise: number;
  effect: number;
  date: string;
  state: string;
};
export type Statement = {
  label: string;
  opening: number;
  membership: number;
  reserved: number;
  refunded: number;
  income: number;
  pledged: number;
  received: number;
  expenses: number;
  adjustments: number;
  available: number;
  rows: Row[];
};

export function reconcile(
  entries: Item[],
  fees: Fee[],
  events: { id: string; title: string }[],
  opening: number,
  since: number,
) {
  const approved = entries.filter((e) => e.state === 'approved');
  const eventsById = new Map(events.map((e) => [e.id, e.title]));
  const originals = new Map(approved.map((e) => [e.id, e]));
  const corrections = new Map<string, number>(),
    paid = new Map<string, number>(),
    spending = new Map<string, number>(),
    budgets = new Map<string, Item>();
  const sum = (map: Map<string, number>, key: string, n: number) =>
    map.set(key, (map.get(key) ?? 0) + n);
  const statement: Statement = {
    label: 'Current period',
    opening,
    membership: 0,
    reserved: 0,
    refunded: 0,
    income: 0,
    pledged: 0,
    received: 0,
    expenses: 0,
    adjustments: 0,
    available: opening,
    rows: [],
  };
  for (const fee of fees) {
    if (['paid', 'refund_due'].includes(fee.status)) statement.reserved += fee.paise;
    if (fee.status === 'refunded' && +(fee.refundedAt ?? fee.createdAt) > since)
      statement.refunded += fee.paise;
    if (fee.status !== 'approved') continue;
    const date = fee.decidedAt ?? fee.createdAt;
    if (+date <= since) continue;
    statement.membership += fee.paise;
    statement.rows.push({
      kind: 'membership',
      id: fee.id,
      description: 'Membership fee',
      date: date.toISOString(),
      paise: fee.paise,
      effect: fee.paise,
      state: 'approved',
      originalId: '',
      event: '',
    });
  }
  for (const e of approved) {
    const source = e.kind === 'adjustment' ? originals.get(e.originalId!) : e;
    if (e.kind === 'adjustment') sum(corrections, e.originalId!, e.paise);
    if (source?.kind === 'receipt') sum(paid, source.originalId!, e.paise);
    if (source?.kind === 'expense') sum(spending, e.eventId!, e.paise);
    if (e.kind === 'budget') budgets.set(e.eventId!, e);
    if (!e.decidedAt || +e.decidedAt <= since) continue;
    const effect =
      source?.kind === 'expense'
        ? -e.paise
        : ['budget', 'pledge'].includes(source?.kind ?? '')
          ? 0
          : e.paise;
    if (e.kind === 'adjustment' && source?.kind === 'pledge') statement.pledged += e.paise;
    else if (e.kind === 'adjustment') statement.adjustments += effect;
    else if (e.kind === 'pledge') statement.pledged += e.paise;
    else if (e.kind === 'receipt') statement.received += e.paise;
    else if (e.kind === 'expense') statement.expenses += e.paise;
    else if (e.kind === 'income') statement.income += e.paise;
    statement.rows.push({
      id: e.id,
      kind: e.kind,
      description: e.description,
      event: eventsById.get(e.eventId ?? '') ?? '',
      date: e.decidedAt.toISOString(),
      state: e.state,
      originalId: e.originalId ?? '',
      paise: e.paise,
      effect,
    });
  }
  for (const e of entries.filter((e) => e.kind === 'budget' && e.state === 'pending')) {
    statement.rows.push({
      id: e.id,
      kind: e.kind,
      description: e.description,
      event: eventsById.get(e.eventId ?? '') ?? '',
      date: e.createdAt.toISOString(),
      state: e.state,
      originalId: e.originalId ?? '',
      paise: e.paise,
      effect: 0,
    });
  }
  statement.rows.sort((a, b) => a.date.localeCompare(b.date));
  statement.available = statement.rows.reduce((n, row) => n + row.effect, opening);
  if (!Number.isSafeInteger(statement.available))
    throw new Error('Balance exceeds supported range');
  return { statement, originals, corrections, paid, spending, budgets };
}
export async function ledger(tx: Prisma.TransactionClient) {
  const [entries, fees, events, periods, policy] = await Promise.all([
    tx.financeEntry.findMany({
      omit: { receipt: true },
      orderBy: [{ decidedAt: 'asc' }, { createdAt: 'asc' }],
    }),
    tx.membershipApplication.findMany({
      where: { status: { in: ['approved', 'paid', 'refund_due', 'refunded'] } },
      select: {
        id: true,
        status: true,
        paise: true,
        createdAt: true,
        decidedAt: true,
        refundedAt: true,
      },
    }),
    tx.event.findMany({
      select: { id: true, title: true, startsAt: true },
      orderBy: { startsAt: 'desc' },
    }),
    tx.financePeriod.findMany({
      select: { id: true, label: true, closedAt: true, carry: true },
      orderBy: { closedAt: 'desc' },
    }),
    currentPolicy(tx),
  ]);
  const last = periods[0];
  const opening = last?.carry
    ? ((await tx.financePeriod.findUniqueOrThrow({ where: { id: last.id } }))
        .statement as unknown as Statement)
    : undefined;
  const balance = reconcile(
    entries,
    fees,
    events,
    opening?.available ?? 0,
    last?.closedAt.getTime() ?? 0,
  );
  return { ...balance, entries, events, periods, fees, carry: policy.carryForward ?? true };
}
