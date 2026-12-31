'use client';
import { useState } from 'react';
import { RoleCode } from '@csi/shared';
import { useAuth } from '@/components/auth-context';
import { OperationsPage, useRecords } from '@/components/operations';
import { Receipt, Submit, Method, money, type Purchase, type Plan } from '@/components/membership';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/field';
import { Notice, EmptyState } from '@/components/ui/feedback';

type Drive = { plans: Plan[]; upi: string | null; finishPending: boolean };
type Ledger = {
  invites?: boolean;
  history?: { id: string; createdAt: string; actorId: string; afterJson: Drive }[];
  drive: Drive | null;
  accepting: boolean;
  items: Purchase[];
  available: number;
  reserved: number;
  refunded: number;
};
export default function Payments() {
  return (
    <OperationsPage memberFeedback title="Membership payments">
      <LedgerView />
    </OperationsPage>
  );
}

function Terms({ drive, reload }: { drive: Drive; reload: () => void }) {
  const [rows, setRows] = useState(drive.plans.length ? drive.plans : [{ years: 1, paise: 0 }]);
  return (
    <details className="space-y-4">
      <summary className="cursor-pointer font-semibold">Fees, GPay QR and closing rules</summary>
      <Submit
        path="/membership/terms"
        label="Save payment settings"
        reload={reload}
        build={(f) => ({
          plans: rows.map((_, i) => ({
            years: Number(f.get('years' + i)),
            paise: Math.round(Number(f.get('fee' + i)) * 100),
          })),
          upi: f.get('upi'),
          finishPending: f.has('finish'),
        })}
      >
        <Input
          id="upi"
          label="Treasurer’s UPI ID"
          hint="Changing this regenerates the GPay QR for unpaid applications."
          name="upi"
          required
          defaultValue={drive.upi ?? ''}
        />
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-2 gap-3">
            <Input
              id={'years' + i}
              name={'years' + i}
              label="Years"
              required
              type="number"
              min={1}
              max={20}
              defaultValue={row.years}
            />
            <Input
              id={'fee' + i}
              name={'fee' + i}
              label="Fee (INR)"
              type="number"
              required
              step="0.01"
              min="0.01"
              defaultValue={row.paise ? row.paise / 100 : ''}
            />
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={rows.length >= 20}
            onClick={() => setRows([...rows, { years: rows.length + 1, paise: 0 }])}
          >
            Add duration
          </Button>
          <Button
            variant="ghost"
            disabled={rows.length === 1}
            onClick={() => setRows(rows.slice(0, -1))}
          >
            Remove last duration
          </Button>
        </div>
        <label className="block">
          <input type="checkbox" name="finish" defaultChecked={drive.finishPending} /> Continue
          processing unpaid applications after closing
        </label>
      </Submit>
    </details>
  );
}

function LedgerView() {
  const { user } = useAuth();
  const president = user?.roles.includes(RoleCode.PRESIDENT);
  const leader = !!(president || user?.roles.includes(RoleCode.VP));
  const treasurer = !!user?.roles.includes(RoleCode.TREASURER);
  const { data, feedback, reload } = useRecords<Ledger>(
    leader || treasurer ? '/membership/ledger' : '',
  );
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [changed, setChanged] = useState('');
  const [message, setMessage] = useState('');
  if (!leader && !treasurer) return <Notice error>Leadership or Treasurer access required.</Notice>;
  if (!data) return feedback;
  const done =
    (msg: string, id = '') =>
    () => {
      setChanged(id);
      setMessage(msg);
      reload();
    };
  const items = data.items.filter(
    (a) =>
      (!filter || a.status === filter) &&
      [a.user?.name, a.user?.enrollmentNo, a.reference, a.id]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <ButtonLink href="/admin/finance" variant="secondary">
        Branch finances
      </ButtonLink>
      {message && !changed && <Notice>{message}</Notice>}
      <div className="balance-strip grid gap-2 sm:grid-cols-3">
        {(['available', 'reserved', 'refunded'] as const).map((k) => (
          <Card key={k}>
            <p className="capitalize text-text-muted">{k === 'available' ? 'Approved fees' : k}</p>
            <p className="text-2xl font-semibold">{money(data[k])}</p>
          </Card>
        ))}
      </div>
      {president && (
        <Card className="payment-setup space-y-4">
          <ButtonLink href="/admin/drives" variant="secondary">
            Schedule drive
          </ButtonLink>
          {data.drive ? (
            <Terms drive={data.drive} reload={done('Payment settings saved.')} />
          ) : (
            <Notice>Schedule a membership drive before adding fees.</Notice>
          )}
        </Card>
      )}
      {president && data.drive && (
        <Card>
          <details className="space-y-3">
            <summary className="cursor-pointer font-semibold">
              Payment settings history and reset
            </summary>
            <p>
              By default there are no fees or UPI ID and pending applications can finish after
              closing. Reset stops new applications. Restoring keeps submitted fees and changes the
              QR for unpaid applications.
            </p>
            <Submit
              path="/membership/terms"
              label="Reset payment settings"
              build={() => ({ reset: true })}
              reload={done('Payment settings reset.')}
            >
              <label>
                <input required type="checkbox" /> Clear fees and UPI ID
              </label>
            </Submit>
            {data.history?.map(({ id, createdAt, actorId, afterJson: d }) => (
              <div key={id} className="space-y-2 border-t border-border pt-3 break-words">
                <p>
                  {new Date(createdAt).toLocaleString()} · {actorId}
                </p>
                {d.upi ? (
                  <Submit
                    path="/membership/terms"
                    label="Restore these settings"
                    build={() => d}
                    reload={done('Payment settings restored.')}
                  >
                    <p>
                      {d.upi} · {d.plans.map((p) => p.years + ' yr ' + money(p.paise)).join(', ')} ·
                      Pending applications {d.finishPending ? 'continue' : 'pause'} after closing
                    </p>
                  </Submit>
                ) : (
                  <p>Reset to defaults</p>
                )}
              </div>
            ))}
          </details>
        </Card>
      )}
      {leader && data.invites !== false && (
        <Card>
          <details className="space-y-4">
            <summary className="cursor-pointer font-semibold">Register an applicant</summary>
            <Submit
              path="/auth/invite"
              label="Send verification link"
              reload={done(
                'Invitation created. After verification the applicant receives a password setup link.',
              )}
              build={(f) => Object.fromEntries(f)}
            >
              <Input id="name" label="Full name" name="full_name" required />
              <Input id="email" type="email" label="Personal email" name="email" required />
              <Input id="number" label="Enrollment number" name="enrollment_no" required />
              <Input id="reason" label="Registration reason" name="reason" required minLength={3} />
            </Submit>
          </details>
        </Card>
      )}
      {!data.accepting && (
        <Notice>
          Unpaid new applications are paused. Renewals can continue. Paid applications still need a
          decision.
        </Notice>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          id="find"
          label="Name, enrollment, reference or application ID"
          value={query}
          onChange={(e) => {
            setMessage('');
            setQuery(e.target.value);
          }}
        />
        <Select
          id="queue"
          label="Application status"
          value={filter}
          onChange={(e) => {
            setMessage('');
            setFilter(e.target.value);
          }}
        >
          <option value="">All applications</option>
          {['awaiting_payment', 'paid', 'refund_due', 'approved', 'rejected', 'refunded'].map(
            (x) => (
              <option key={x} value={x}>
                {x.replaceAll('_', ' ')}
              </option>
            ),
          )}
        </Select>
      </div>
      <p role="status" className="text-sm text-text-muted">
        Showing {items.length} of {data.items.length} applications
      </p>
      {changed && message && !items.some((a) => a.id === changed) && <Notice>{message}</Notice>}
      {!items.length && <EmptyState title="No matching applications." />}
      {items.map((a) => (
        <Card key={a.id} className="space-y-4 break-words">
          {changed === a.id && message && <Notice>{message}</Notice>}
          <h2 className="text-lg font-semibold">
            {a.user?.name} · {a.user?.enrollmentNo}
          </h2>
          <Receipt item={a} name={a.user?.name ?? ''} />
          {[
            ...(treasurer && a.status === 'awaiting_payment' && (data.accepting || a.renewal)
              ? ['confirm']
              : []),
            ...(leader && a.status === 'paid' ? ['approve'] : []),
            ...(leader && ['paid', 'awaiting_payment'].includes(a.status) ? ['reject'] : []),
            ...(treasurer && a.status === 'refund_due' ? ['refund'] : []),
            ...(leader &&
            a.status === 'approved' &&
            !data.items.some(
              (other) =>
                other.user?.enrollmentNo === a.user?.enrollmentNo &&
                other.status === 'approved' &&
                other.createdAt > a.createdAt,
            )
              ? ['correct']
              : []),
          ].map((kind) => {
            const id = a.id + kind;
            const label =
              kind === 'confirm'
                ? 'Confirm payment'
                : kind === 'approve'
                  ? 'Approve membership'
                  : kind === 'correct'
                    ? 'Correct expiry'
                    : kind === 'refund'
                      ? 'Record completed refund'
                      : a.status === 'paid'
                        ? 'Reject and require full refund'
                        : 'Reject application';
            return (
              <details key={kind + a.status} className="space-y-3 border-t border-border pt-3">
                <summary className="cursor-pointer font-semibold">{label}</summary>
                <Submit
                  path={'/membership/' + a.id + '/action'}
                  label={label}
                  reload={done(
                    (a.user?.name ?? a.id) +
                      ' · ' +
                      (kind === 'approve'
                        ? 'Membership approved.'
                        : kind === 'reject'
                          ? a.status === 'paid'
                            ? 'Rejected. Full refund due.'
                            : 'Application rejected.'
                          : kind === 'refund'
                            ? 'Refund recorded.'
                            : kind === 'confirm'
                              ? 'Payment confirmed.'
                              : 'Expiry corrected.'),
                    a.id,
                  )}
                  build={(f) => ({ kind, ...Object.fromEntries(f) })}
                >
                  {kind === 'refund' && (
                    <>
                      <p>
                        Return {money(a.paise)} outside the website before recording completion.
                      </p>
                      <Method id={id + 'method'} />
                    </>
                  )}
                  {(kind === 'confirm' || kind === 'refund') && (
                    <Input
                      id={id + 'ref'}
                      label="Transaction or cash receipt reference"
                      name="reference"
                      minLength={3}
                      required
                    />
                  )}
                  {(kind === 'approve' || kind === 'correct') && (
                    <Input
                      id={id + 'expiry'}
                      label="Valid through (India time)"
                      name="expiry"
                      type="date"
                      required
                    />
                  )}
                  {(kind === 'correct' || kind === 'reject') && (
                    <Input id={id + 'reason'} label="Reason" name="reason" minLength={3} required />
                  )}
                </Submit>
              </details>
            );
          })}
        </Card>
      ))}
    </>
  );
}
