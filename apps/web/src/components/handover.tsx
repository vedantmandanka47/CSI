'use client';
import { ButtonLink } from './ui/button';
import { RecordDownload } from './record-download';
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
    <section className="space-y-3 break-words rounded-lg border p-4">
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
      <RecordDownload
        href={'/api/admin/handover/report/' + data.termId}
        label={'Download annual CSV'}
      />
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
      <nav className="flex flex-wrap gap-3">
        <ButtonLink variant="secondary" href="/admin/attendance">
          Attendance
        </ButtonLink>
        <ButtonLink variant="secondary" href="/admin/finance">
          Financial statements
        </ButtonLink>
        {data.president && (
          <ButtonLink variant="secondary" href="/admin/terms">
            Term rollover
          </ButtonLink>
        )}
      </nav>
      <form
        key={data.digest}
        onChange={action.clear}
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (action.busy) return;
          const events = new FormData(e.currentTarget).getAll('carry');
          void action.run(async () => {
            const result = await apiClient.post<{ saved: boolean }>(path, {
              digest: data.digest,
              events,
            });
            if (!result?.saved)
              throw Error('Transfer choices not confirmed. Reload before retrying.');
            reload();
          }, 'Transfer choices saved.');
        }}
      >
        <fieldset disabled={action.busy} className="min-w-0 space-y-4 break-words">
          {data.report.items.map((i) => (
            <article key={i.id} className="space-y-2 rounded-lg border p-4">
              <h3 className="font-semibold">{i.title}</h3>
              <p>
                {i.state} · {i.count} verified attendees · {i.documents} records
              </p>
              {i.unfinished ? (
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="carry" value={i.id} defaultChecked={i.carry} />
                  Carry forward {i.title}
                </label>
              ) : (
                <p>Files scheduled for cleanup</p>
              )}
              {data.president && (
                <RecordDownload
                  href={'/api/admin/handover/archive/' + i.id}
                  label={'Download ' + i.title + ' ZIP'}
                />
              )}
            </article>
          ))}
        </fieldset>
        {data.report.items.some((i) => i.unfinished) && (
          <Button type="submit" isLoading={action.busy} loadingText="Saving…">
            Save transfer choices
          </Button>
        )}
        {action.feedback}
      </form>
      {data.pendingFiles > 0 && <p>{data.pendingFiles} stored files awaiting removal.</p>}
      {data.history.map((h) => (
        <div key={h.termId}>
          <RecordDownload
            href={'/api/admin/handover/report/' + h.termId}
            label={'Download ' + h.term.code + ' annual CSV'}
          />
        </div>
      ))}
    </>
  );
}
