'use client';
import { MotionInput } from '@/components/ui/motion-controls';
import Link from 'next/link';
import { money } from './membership';
import { useAction, useRecords } from './operations';
import { Button } from './ui/button';
import { Notice } from './ui/feedback';
import { apiClient } from '@/lib/api-client';

export type Annual = {
  termId: string;
  digest: string;
  president: boolean;
  pendingFiles: number;
  people: { id: string; name: string; email: string }[];
  history: { termId: string; term: { code: string } }[];
  report: {
    term: string;
    ran: number;
    available: number;
    reserved: number;
    opening: number;
    pending: number;
    items: {
      id: string;
      title: string;
      state: string;
      unfinished: boolean;
      carry: boolean;
      documents: number;
      count: number;
    }[];
  };
};
export function YearSummary({ data }: { data: Annual }) {
  const r = data.report;
  const kept = r.items.filter((i) => i.carry);
  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h3 className="font-semibold">
        {r.term} · {r.ran} events held
      </h3>
      <dl className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ['Closing', r.available],
            ['Reserved', r.reserved],
            ['Next opening', r.opening],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="font-semibold">{money(value)}</dd>
          </div>
        ))}
      </dl>
      <p>
        Saved for transfer ({kept.length}) · {kept.map((i) => i.title).join(', ') || 'None'}
      </p>
      <p>Cleanup will close files for {r.items.length - kept.length} events.</p>
      {r.pending > 0 && (
        <Notice error>
          Resolve {r.pending} pending financial requests or carry their unfinished events before
          closing.
        </Notice>
      )}
      <a className="underline" href={'/api/admin/handover/report/' + data.termId}>
        Download annual CSV
      </a>
    </section>
  );
}
export function HandoverReview() {
  const path = '/admin/handover';
  const { data, feedback, reload } = useRecords<Annual>(path);
  const action = useAction();
  if (!data) return feedback;
  return (
    <>
      <YearSummary data={data} />
      <p>
        Save unfinished events to keep their documents, budgets and tasks. Download records for the
        official CSI Drive before closing the term. Export attendance and finances separately.
      </p>
      <nav className="flex flex-wrap gap-4 underline">
        <Link href="/admin/attendance">Attendance</Link>
        <Link href="/admin/finance">Financial statements</Link>
        {data.president && <Link href="/admin/terms">Term rollover</Link>}
      </nav>
      <form
        key={data.digest}
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const events = new FormData(e.currentTarget).getAll('carry');
          void action.run(async () => {
            await apiClient.post(path, { digest: data.digest, events });
            reload();
          }, 'Transfer choices saved.');
        }}
      >
        {data.report.items.map((i) => (
          <article key={i.id} className="space-y-2 rounded-lg border p-4">
            <h3 className="font-semibold">{i.title}</h3>
            <p>
              {i.state} · {i.count} verified attendees · {i.documents} records
            </p>
            {i.unfinished ? (
              <label className="flex items-center gap-2">
                <MotionInput type="checkbox" name="carry" value={i.id} defaultChecked={i.carry} />
                Carry forward {i.title}
              </label>
            ) : (
              <p>Files scheduled for cleanup</p>
            )}
            {data.president && (
              <a className="underline" href={'/api/admin/handover/archive/' + i.id}>
                Download {i.title} ZIP
              </a>
            )}
          </article>
        ))}
        {data.report.items.some((i) => i.unfinished) && (
          <Button type="submit" isLoading={action.busy}>
            Save transfer choices
          </Button>
        )}
      </form>
      {action.feedback}
      {data.pendingFiles > 0 && <p>{data.pendingFiles} stored files awaiting removal.</p>}
      {data.history.map((h) => (
        <p key={h.termId}>
          <a className="underline" href={'/api/admin/handover/report/' + h.termId}>
            Download {h.term.code} annual CSV
          </a>
        </p>
      ))}
    </>
  );
}
