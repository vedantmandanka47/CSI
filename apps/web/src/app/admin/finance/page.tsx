'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { OperationsPage, useRecords } from '@/components/operations';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/field';
import { Badge } from '@/components/ui/badge';
import { Notice } from '@/components/ui/feedback';
import { apiClient } from '@/lib/api-client';
import { readFile } from '@/components/workspace/assets';

import { FinanceDialog, FinanceSections } from './controls';
import './finance.css';
const labels = {
  budget: 'Budget',
  expense: 'Expense',
  income: 'Other income',
  pledge: 'Sponsorship commitment',
  receipt: 'Sponsor payment',
  adjustment: 'Adjustment',
};
type Kind = keyof typeof labels;
type Entry = {
  id: string;
  kind: Kind;
  description: string;
  state: string;
  eventId: string | null;
  originalId: string | null;
  paise: number;
  adjusted: number;
  collected: number;
  decision: string | null;
  createdAt: string;
  overrun: number | null;
  mime: string | null;
};
type Data = {
  summary: {
    opening: number;
    available: number;
    membership: number;
    reserved: number;
    income: number;
    pledged: number;
    received: number;
    expenses: number;
    adjustments: number;
    refunded: number;
  };
  access: { president: boolean; submit: boolean; review: boolean; detail: boolean };
  entries: Entry[];
  events: { id: string; title: string; startsAt: string; spent: number; budget: number }[];
  fees: { id: string; paise: number; date: string }[];
  periods: { id: string; label: string; carry: boolean; closedAt: string }[];
  carry: boolean;
};
const money = (n: number) =>
  new Intl.NumberFormat('en-IN', { currency: 'INR', style: 'currency' }).format(n / 100);
const tabs = ['Review', 'Budgets', 'Sponsorships', 'Ledger', 'Statements'] as const;
type Dialog =
  | { kind: Kind; id: string }
  | { kind: 'review'; item: Entry; step: 'approve' | 'reject' | 'authorize' }
  | { kind: 'close' };
function paise(value: string) {
  if (!/^-?\d+(\.\d{1,2})?$/.test(value)) throw Error('Use rupees and up to two decimal places.');
  const [units, part = ''] = value.replace('-', '').split('.');
  return (Number(units) * 100 + Number(part.padEnd(2, '0'))) * (value.startsWith('-') ? -1 : 1);
}
export default function Page() {
  return (
    <OperationsPage title="Branch finances">
      <Suspense fallback={<p>Loading finances…</p>}>
        <Finance />
      </Suspense>
    </OperationsPage>
  );
}
function Finance() {
  const initial = useSearchParams().get('event') ?? '';
  const [eventId, setEvent] = useState(initial),
    [tab, setTab] = useState<(typeof tabs)[number]>(initial ? 'Budgets' : 'Review'),
    [dialog, setDialog] = useState<Dialog>(),
    [message, setMessage] = useState(''),
    [period, setPeriod] = useState('');
  function open(button: HTMLButtonElement, value: Dialog) {
    // Native dialog.close() returns focus to the element active at showModal(), even on touch.
    button.focus({ preventScroll: true });
    setDialog(value);
  }
  const { data, feedback, refresh } = useRecords<Data>('/finance');
  if (!data) return feedback;
  const { summary: s, access: a, entries, events } = data;
  const team = events?.find((e) => e.id === eventId);
  const name = (e: Data['events'][number]) =>
    e.title +
    ' · ' +
    new Date(e.startsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) +
    ' IST';
  const pending = (e: Entry) => ['pending', 'overrun'].includes(e.state);
  const shown = entries?.filter(
    (e) =>
      (!eventId || e.eventId === eventId) &&
      (tab === 'Review'
        ? pending(e)
        : tab === 'Budgets'
          ? e.kind === 'budget'
          : tab === 'Sponsorships'
            ? ['pledge', 'receipt'].includes(e.kind)
            : true),
  );
  const action =
    dialog?.kind === 'review'
      ? dialog.step === 'authorize'
        ? 'Authorize overrun'
        : dialog.step === 'approve'
          ? 'Approve request'
          : 'Reject request'
      : dialog?.kind === 'close'
        ? 'Close period'
        : 'Submit for approval';
  const original = (id: string) =>
    entries.find((e) => e.id === id)?.description ?? 'Membership fee';
  return (
    <>
      <section className="balance-strip grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries({
          'Available balance': s.available,
          'Reserved fees': s.reserved,
          'Sponsor commitments': s.pledged,
          'Sponsor payments': s.received,
        }).map(([title, value]) => (
          <Card key={title}>
            <p className="text-sm text-text-muted">{title}</p>
            <p className="mt-2 font-display text-2xl font-bold">{money(value)}</p>
          </Card>
        ))}
      </section>
      <Card className="space-y-3">
        <h2 className="font-bold">Current period</h2>
        <dl className="period-breakdown grid gap-2 grid-cols-2 lg:grid-cols-3">
          {Object.entries({
            'Opening balance': s.opening,
            'Approved fees': s.membership,
            'Other income': s.income,
            Expenses: s.expenses,
            'Net adjustments': s.adjustments,
            'Refunded fees': s.refunded,
          }).map(([title, value]) => (
            <div key={title}>
              <dt className="text-text-muted text-sm">{title}</dt>
              <dd className="font-semibold">{money(value)}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-text-muted">
          Reserved fees and unpaid sponsorships cannot be spent. Approved budgets set limits.
          Expenses reduce the balance only after final approval.
        </p>
      </Card>
      {a.detail && (
        <>
          <FinanceSections
            tab={tab}
            entries={entries}
            buttons={tabs.map((t) => (
              <Button
                key={t}
                className="relative"
                variant="ghost"
                aria-pressed={tab === t}
                onClick={() => {
                  setTab(t);
                  setMessage('');
                }}
              >
                {t}
              </Button>
            ))}
          >
            {message && <Notice>{message}</Notice>}
            {tab === 'Statements' ? (
              <Card className="space-y-4">
                <Select
                  id="period"
                  label="Download statement"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                >
                  <option value="">Current period</option>
                  {data.periods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} · {p.carry ? 'Carried forward' : 'Closed without carry'}
                    </option>
                  ))}
                </Select>
                <div className="flex gap-4">
                  {['pdf', 'xlsx', 'csv'].map((f) => (
                    <a
                      key={f}
                      className="font-bold text-primary underline"
                      download
                      href={'/api/finance/report/' + f + (period ? '?period=' + period : '')}
                    >
                      {f === 'xlsx' ? 'Excel' : f.toUpperCase()}
                    </a>
                  ))}
                </div>
                {a.president && (
                  <>
                    <p>
                      At close, the next opening balance will be{' '}
                      {money(data.carry ? s.available : 0)}. Review carry-forward in President
                      settings.
                    </p>
                    <Button
                      variant="secondary"
                      onClick={(click) => open(click.currentTarget, { kind: 'close' })}
                    >
                      Close financial period
                    </Button>
                  </>
                )}
              </Card>
            ) : (
              <>
                <Select
                  label="Filter requests by event"
                  id="filter-event"
                  value={eventId}
                  onChange={(e) => setEvent(e.target.value)}
                >
                  <option value="">All events and branch entries</option>
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>
                      {name(e)}
                    </option>
                  ))}
                </Select>
                {team && (
                  <Card>
                    <p>
                      Approved budget {money(team.budget)} · Spent {money(team.spent)} · Remaining{' '}
                      {money(team.budget - team.spent)}
                    </p>
                  </Card>
                )}
                {a.submit && (
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(labels) as Kind[]).map((k) => (
                      <Button
                        key={k}
                        variant="secondary"
                        onClick={(click) =>
                          open(click.currentTarget, { kind: k, id: crypto.randomUUID() })
                        }
                      >
                        New {labels[k].toLowerCase()}
                      </Button>
                    ))}
                  </div>
                )}
                {!shown.length && <p>No matching requests.</p>}
                {shown.map((e) => {
                  const event = events.find((t) => t.id === e.eventId);
                  return (
                    <div key={e.id} data-entry={e.id}>
                      <Card className="space-y-3 break-words tabular-nums">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-lg font-bold">
                            {labels[e.kind]} · {money(e.paise)}
                          </h3>
                          <Badge variant={e.state === 'approved' ? 'success' : 'default'}>
                            {e.state === 'overrun' ? 'Additional approval required' : e.state}
                          </Badge>
                        </div>
                        <p>{e.description}</p>
                        <p className="text-sm text-text-muted">
                          {event ? name(event) : 'Branch'} · Submitted{' '}
                          {new Date(e.createdAt).toLocaleDateString()} · {e.id}
                        </p>
                        {e.originalId && (
                          <p>
                            Linked to {original(e.originalId)} · {e.originalId}
                          </p>
                        )}
                        {e.kind === 'pledge' && (
                          <p>
                            Received {money(e.collected)} · Outstanding{' '}
                            {money(e.adjusted - e.collected)}
                          </p>
                        )}
                        {e.adjusted !== e.paise && <p>After corrections {money(e.adjusted)}</p>}
                        {e.mime && (
                          <a
                            className="block text-primary underline"
                            download
                            href={'/api/finance/receipts/' + e.id}
                          >
                            Download receipt
                          </a>
                        )}
                        {e.decision && <p>{e.decision}</p>}
                        {e.overrun && <p>Budget exceeded by {money(e.overrun)}</p>}
                        {a.review && pending(e) && (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              onClick={(click) =>
                                open(click.currentTarget, {
                                  kind: 'review',
                                  item: e,
                                  step: e.state === 'overrun' ? 'authorize' : 'approve',
                                })
                              }
                            >
                              {e.state === 'overrun' ? 'Review overrun' : 'Review request'}
                            </Button>
                            <Button
                              variant="secondary"
                              onClick={(click) =>
                                open(click.currentTarget, {
                                  kind: 'review',
                                  item: e,
                                  step: 'reject',
                                })
                              }
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </Card>
                    </div>
                  );
                })}
                {tab === 'Ledger' && !eventId && (
                  <details>
                    <summary>Approved membership payments ({data.fees.length})</summary>
                    {data.fees.map((f) => (
                      <p className="break-all py-2" key={f.id}>
                        {f.date.slice(0, 10)} · {money(f.paise)} · {f.id}
                      </p>
                    ))}
                  </details>
                )}
              </>
            )}
          </FinanceSections>
          {dialog && (
            <FinanceDialog
              title={
                dialog.kind === 'close' || dialog.kind === 'review' ? action : labels[dialog.kind]
              }
              confirm={action}
              onDismiss={() => setDialog(undefined)}
              onSubmit={async (form) => {
                let payload: object;
                if (dialog.kind === 'close')
                  payload = {
                    action: 'close',
                    label: form.get('label'),
                    available: s.available,
                    carry: data.carry,
                    previous: data.periods[0]?.id ?? null,
                  };
                else if (dialog.kind === 'review')
                  payload = {
                    action: 'review',
                    id: dialog.item.id,
                    step: dialog.step,
                    reason: form.get('reason') || undefined,
                    overrun: dialog.item.overrun ?? undefined,
                  };
                else {
                  const file = form.get('file');
                  if (file instanceof File && file.size > 10485760)
                    throw Error('Select a file up to 10 MB.');
                  payload = {
                    action: 'submit',
                    kind: dialog.kind,
                    id: dialog.id,
                    description: form.get('description'),
                    paise: paise(String(form.get('amount'))),
                    eventId: form.get('eventId') || undefined,
                    originalId: form.get('originalId') || undefined,
                    file: file instanceof File && file.size ? await readFile(file) : undefined,
                  };
                }
                const res = await apiClient.post<{ state: string }>('/finance', payload);
                return res.state;
              }}
              onSaved={(state) => {
                setMessage(
                  state === 'overrun'
                    ? 'Additional approval is required. Review the updated excess.'
                    : 'Recorded · ' + state,
                );
                if (dialog.kind !== 'close') {
                  setTab('Review');
                  setEvent('');
                }
                refresh();
              }}
            >
              {dialog.kind === 'close' ? (
                <>
                  <p>
                    Save the closing statement for {money(s.available)} and open the next period
                    with {money(data.carry ? s.available : 0)}. This cannot be undone.
                  </p>
                  <Input
                    id="label"
                    label="Period name"
                    name="label"
                    required
                    minLength={3}
                    maxLength={300}
                  />
                </>
              ) : dialog.kind === 'review' ? (
                <>
                  <p>
                    {labels[dialog.item.kind]} · {money(dialog.item.paise)}
                  </p>
                  <p>{dialog.item.description}</p>
                  {dialog.step === 'authorize' && (
                    <p>Authorize spending {money(dialog.item.overrun!)} above the event budget.</p>
                  )}
                  {dialog.step !== 'approve' && (
                    <Input
                      id="reason"
                      label="Reason"
                      name="reason"
                      required
                      minLength={3}
                      maxLength={300}
                    />
                  )}
                </>
              ) : (
                <>
                  {dialog.kind === 'receipt' || dialog.kind === 'adjustment' ? (
                    <Select
                      id="original"
                      name="originalId"
                      label={dialog.kind === 'receipt' ? 'Sponsor commitment' : 'Original entry'}
                      required
                    >
                      <option value="">Choose an approved entry</option>
                      {entries
                        .filter(
                          (e) =>
                            e.state === 'approved' &&
                            (dialog.kind === 'receipt'
                              ? e.kind === 'pledge'
                              : e.kind === 'receipt' ||
                                e.kind === 'income' ||
                                e.kind === 'pledge' ||
                                e.kind === 'expense'),
                        )
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {labels[e.kind]} · {e.description} · {money(e.adjusted)} ·{' '}
                            {e.id.slice(0, 8)}
                          </option>
                        ))}
                      {dialog.kind === 'adjustment' &&
                        data.fees.map((f) => (
                          <option key={f.id} value={f.id}>
                            Membership · {f.id} · {money(f.paise)}
                          </option>
                        ))}
                    </Select>
                  ) : (
                    <Select
                      id="event"
                      label="Event"
                      name="eventId"
                      defaultValue={eventId}
                      required={['budget', 'expense'].includes(dialog.kind)}
                    >
                      <option value="">
                        {['budget', 'expense'].includes(dialog.kind) ? 'Select an event' : 'Branch'}
                      </option>
                      {events.map((e) => (
                        <option key={e.id} value={e.id}>
                          {name(e)}
                        </option>
                      ))}
                    </Select>
                  )}
                  <Textarea
                    id="description"
                    name="description"
                    label={
                      dialog.kind === 'pledge'
                        ? 'Sponsor and commitment'
                        : 'Description or reference'
                    }
                    minLength={3}
                    maxLength={300}
                    required
                  />
                  <Input
                    id="amount"
                    name="amount"
                    label="Amount in INR"
                    required
                    inputMode="decimal"
                    hint={
                      dialog.kind === 'adjustment'
                        ? 'Use a negative amount for reductions. Attach a receipt for expense increases.'
                        : dialog.kind === 'budget'
                          ? 'Enter the full revised budget.'
                          : undefined
                    }
                  />
                  <Input
                    id="file"
                    type="file"
                    label="Receipt"
                    hint="PDF, PNG or JPEG up to 10 MB"
                    name="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    required={dialog.kind === 'expense'}
                    optional={dialog.kind !== 'expense'}
                  />
                </>
              )}
            </FinanceDialog>
          )}
        </>
      )}
    </>
  );
}
