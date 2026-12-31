'use client';
import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import { useRecords } from './operations';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input, Select } from './ui/field';
import { Notice } from './ui/feedback';
import { apiClient } from '@/lib/api-client';

export type Plan = { years: number; paise: number };
export type Purchase = Plan & {
  id: string;
  renewal?: boolean;
  method: string;
  status: string;
  reference: string | null;
  createdAt: string;
  receivedAt: string | null;
  expiry: string | null;
  reason: string | null;
  refundMethod: string | null;
  refundReference: string | null;
  refundedAt: string | null;
  user?: { name: string; enrollmentNo: string } | null;
};
type Mine = {
  recovery?: { held: boolean; deadline: string; ready: boolean } | null;
  renewal?: boolean;
  methods?: string;
  items: Purchase[];
  plans: Plan[];
  upi: string | null;
  qr: string | null;
  accepting: boolean;
  enrollmentNo: string | null;
};
export const money = (paise: number) =>
  (paise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
const date = (s: string) =>
  new Date(s).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' });
function label(p: Plan) {
  return money(p.paise) + ' for ' + p.years + (p.years === 1 ? ' year' : ' years');
}

export function Submit({
  path,
  build,
  children,
  reload,
  label,
}: {
  path: string;
  build: (f: FormData) => unknown;
  children: ReactNode;
  reload: () => void;
  label: string;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setError('');
        try {
          await apiClient.post(path, build(new FormData(event.currentTarget)));
          reload();
        } catch (e) {
          setError(e instanceof Error ? e.message : 'Please try again.');
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && <Notice error>{error}</Notice>}
      <Button type="submit" isLoading={busy}>
        {label}
      </Button>
    </form>
  );
}

export function Method({ id, methods }: { id: string; methods?: string }) {
  return (
    <Select id={id} name="method" label="Payment method">
      {methods !== 'cash' && <option value="gpay">GPay</option>}
      {methods !== 'gpay' && <option value="cash">Cash</option>}
    </Select>
  );
}
export function Receipt({ item: a, name }: { item: Purchase; name: string }) {
  const [failed, setFailed] = useState(false);
  function download() {
    try {
      setFailed(false);
      const text = [
        'CSI GCET | Membership receipt',
        a.id,
        name,
        label(a),
        a.method.toUpperCase() + ' • ' + a.reference,
        date(a.receivedAt!),
        a.status.replaceAll('_', ' '),
        a.expiry ? 'Valid until ' + date(a.expiry) : '',
        a.refundedAt
          ? 'Refunded ' +
            money(a.paise) +
            ' on ' +
            date(a.refundedAt) +
            ' via ' +
            a.refundMethod +
            ' • ' +
            a.refundReference
          : '',
      ].join('\n');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      link.download = 'CSI-' + a.id + '.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      setFailed(true);
    }
  }
  return (
    <div className="space-y-2 break-words">
      <p className="font-semibold capitalize">
        {a.renewal ? 'Renewal · ' : ''}
        {a.status.replaceAll('_', ' ')} · {label(a)}
      </p>
      <p className="text-sm text-text-muted">
        {date(a.createdAt)} · {a.method.toUpperCase()} · {a.id}
      </p>
      {a.expiry && <p>Valid until {date(a.expiry)}</p>}
      {a.reason && <p>Decision reason · {a.reason}</p>}
      {a.refundedAt && (
        <p>
          Refunded {money(a.paise)} via {a.refundMethod} · {a.refundReference}
        </p>
      )}
      {a.receivedAt && (
        <>
          <p>
            Received {date(a.receivedAt)} · {a.reference}
          </p>
          <Button size="sm" variant="secondary" onClick={download}>
            Download receipt
          </Button>
          {failed && <Notice error>Could not prepare the receipt. Try again.</Notice>}
        </>
      )}
    </div>
  );
}
export function Membership({ applicant = false, name }: { applicant?: boolean; name: string }) {
  const { data, feedback, reload } = useRecords<Mine>('/membership/mine');
  if (!data) return applicant ? feedback : null;
  if (!applicant && !data.items.length && !data.renewal && !data.recovery) return null;
  const canApply =
    (applicant || data.renewal) &&
    !data.items.some(
      (a) =>
        a.status === 'paid' ||
        a.status === 'awaiting_payment' ||
        (applicant && a.status === 'approved'),
    );
  return (
    <Card className="space-y-5">
      <h2 className="text-xl font-semibold">
        {applicant ? 'Membership applications' : 'Membership and receipts'}
      </h2>
      {data.recovery && (
        <div className="space-y-2 rounded-md bg-surface-raised p-4">
          <h3 className="font-semibold">Membership expired</h3>
          {data.recovery.held ? (
            <p>
              Records are protected during a paid renewal review or an active Mentor appointment.
            </p>
          ) : (
            <>
              <p>Recovery ends {new Date(data.recovery.deadline).toLocaleString()}.</p>
              {data.recovery.ready ? (
                <a
                  className="inline-block font-semibold underline"
                  href="/api/membership/archive"
                  download
                >
                  Download achievements and certificates (ZIP)
                </a>
              ) : (
                <p>Your archive is currently unavailable.</p>
              )}
            </>
          )}
        </div>
      )}
      {canApply &&
        (data.plans.length ? (
          <details open={applicant} className="space-y-4">
            <summary className="cursor-pointer font-semibold text-primary">
              {applicant ? 'Choose a membership plan' : 'Renew membership'}
            </summary>
            <Submit
              path={applicant ? '/membership/apply' : '/membership/renew'}
              label={applicant ? 'Submit application' : 'Request renewal'}
              reload={reload}
              build={(f) => ({
                ...data.plans[Number(f.get('plan'))],
                method: f.get('method'),
                enrollment: f.get('enrollment') ?? undefined,
              })}
            >
              {data.enrollmentNo ? (
                <p>Enrollment · {data.enrollmentNo}</p>
              ) : (
                <Input
                  id="enrollment"
                  name="enrollment"
                  label="Enrollment number"
                  pattern="[a-zA-Z0-9]{6,20}"
                  required
                />
              )}
              <Select id="plan" label="Membership duration and fee" name="plan">
                {data.plans.map((p, i) => (
                  <option key={p.years} value={i}>
                    {label(p)}
                  </option>
                ))}
              </Select>
              <Method id="method" methods={data.methods} />
              <p className="text-sm">
                Payment instructions appear after submission. The Treasurer confirms your payment
                before leadership reviews your application.
              </p>
            </Submit>
          </details>
        ) : (
          <Notice>
            {applicant ? 'Applications are closed.' : 'Contact leadership for renewal fees.'}
          </Notice>
        ))}
      {data.items.map((a) => (
        <section className="space-y-3 border-t border-border pt-4" key={a.id}>
          <Receipt item={a} name={name} />
          <p className="text-sm text-text-muted">
            For payment questions, show your reference to the Treasurer.{' '}
            <a className="underline" href="/terms">
              Fees and refunds
            </a>
          </p>
          {a.status === 'paid' && (
            <Notice>
              Payment confirmed. The President or Vice President reviews your application next.
            </Notice>
          )}
          {a.status === 'awaiting_payment' && data.accepting && (
            <p>
              The Treasurer will match your payment. If you have already paid, keep your reference
              and do not pay twice.
            </p>
          )}
          {a.status === 'awaiting_payment' &&
            (!data.accepting ? (
              <Notice>
                Processing paused. Do not pay. Contact the Treasurer if you already paid.
              </Notice>
            ) : a.method === 'cash' ? (
              <p>Pay {money(a.paise)} to the Treasurer in cash. Keep your receipt.</p>
            ) : (
              data.qr && (
                <>
                  <p>
                    Scan in GPay to pay {money(a.paise)} to{' '}
                    <strong className="break-all">{data.upi}</strong>. Keep the transaction
                    reference. No upload required.
                  </p>
                  <Image src={data.qr} unoptimized width={240} height={240} alt="GPay payment QR" />
                </>
              )
            ))}
          {a.status === 'refund_due' && (
            <Notice>The Treasurer owes you a full refund of {money(a.paise)}.</Notice>
          )}
        </section>
      ))}
      {(applicant ||
        data.items.some((a) => ['paid', 'awaiting_payment', 'refund_due'].includes(a.status))) && (
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Refresh status
        </Button>
      )}
    </Card>
  );
}
