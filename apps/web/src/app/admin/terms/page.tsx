'use client';
import { useState } from 'react';
import {
  type AcademicTermListResponse,
  type AcademicTermResponse,
  type RolloverHistoryResponse,
  type TermSnapshotResponse,
  PermissionCode,
  CreateAcademicTermSchema,
} from '@csi/shared';
import { OperationsPage, useRecords, ActionDialog } from '@/components/operations';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';
import { Dialog, useReviewDialog } from '@/components/ui/dialog';
import { TableRegion } from '@/components/ui/data-view';
import { Input } from '@/components/ui/field';
import { Notice, EmptyState } from '@/components/ui/feedback';
import { apiClient } from '@/lib/api-client';
import { memberDate } from '@/lib/member-records';
import { Rollover } from '@/components/rollover';

export default function TermsPage() {
  return (
    <OperationsPage memberFeedback title="Academic terms" permission={PermissionCode.SETTINGS_EDIT}>
      <Terms />
    </OperationsPage>
  );
}

function Terms() {
  const { data, feedback, reload } = useRecords<AcademicTermListResponse>('/admin/terms');
  const [modal, setModal] = useState<'new' | 'rollover' | 'history' | AcademicTermResponse>();
  const [archive, setArchive] = useState('');
  const [message, setMessage] = useState('');
  const current = data?.data.find((t) => t.isCurrent);
  const drafts = data?.data.filter((t) => t.status === 'draft' && !t.isCurrent) ?? [];
  const close = () => setModal(undefined);
  const view = useReviewDialog(() => {
    close();
    setArchive('');
  });
  const snapshot = (id: string) => {
    close();
    setArchive(id);
  };
  return (
    <>
      <div className="action-shelf flex flex-wrap gap-3">
        <Button
          onClick={() => {
            setMessage('');
            setModal('new');
          }}
        >
          Create term
        </Button>
        <Button variant="secondary" onClick={() => setModal('history')}>
          Rollover history
        </Button>
        <ButtonLink variant="secondary" href="/admin/members">
          Membership
        </ButtonLink>
        <ButtonLink variant="secondary" href="/admin/drives">
          Recruitment windows
        </ButtonLink>
      </div>
      {message && <Notice>{message}</Notice>}
      {feedback}
      {data && (
        <>
          <Card className="term-record space-y-4 break-words">
            <p className="font-medium">Current term</p>
            <SectionHeader
              title={current?.name || 'No active term'}
              description={
                current
                  ? memberDate(current.startDate) + ' – ' + memberDate(current.endDate)
                  : 'Create a draft and review the rollover to activate a term.'
              }
            />
            <Button
              disabled={!drafts.length}
              onClick={() => {
                setMessage('');
                setModal('rollover');
              }}
            >
              Start rollover
            </Button>
            {!drafts.length && <p className="text-sm text-text-muted">A draft term is required.</p>}
          </Card>
          <TableRegion
            label="Academic terms"
            className="rounded-lg border border-border bg-surface"
          >
            <table className="review-table w-full md:min-w-[780px] text-left text-sm">
              <thead className="bg-surface-raised">
                <tr>
                  {['Term', 'Dates', 'Status', 'Appointments', 'Events', 'Actions'].map((h) => (
                    <th scope="col" className="p-4" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.data.map((t) => (
                  <tr key={t.id}>
                    <th scope="row" className="max-w-xs break-words p-4">
                      {t.name}
                      <p className="font-normal">{t.code}</p>
                    </th>
                    <td className="p-4">
                      <span aria-hidden="true" className="md:hidden font-medium">
                        Dates ·{' '}
                      </span>
                      {memberDate(t.startDate)} – {memberDate(t.endDate)}
                    </td>
                    <td className="p-4">
                      <span aria-hidden="true" className="md:hidden font-medium">
                        Status ·{' '}
                      </span>
                      {t.isCurrent ? 'Current' : t.status}
                    </td>
                    <td className="p-4">
                      <span aria-hidden="true" className="md:hidden font-medium">
                        Appointments ·{' '}
                      </span>
                      {t.activeAppointmentsCount ?? '—'}
                    </td>
                    <td className="p-4">
                      <span aria-hidden="true" className="md:hidden font-medium">
                        Events ·{' '}
                      </span>
                      {t.eventsCount ?? '—'}
                    </td>
                    <td className="p-4">
                      <span aria-hidden="true" className="md:hidden font-medium">
                        Actions ·{' '}
                      </span>
                      {t.status === 'archived' ? (
                        <Button size="sm" variant="secondary" onClick={() => snapshot(t.id)}>
                          View snapshot
                        </Button>
                      ) : t.status === 'draft' && !t.isCurrent ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setMessage('');
                            setModal(t);
                          }}
                        >
                          Delete draft
                        </Button>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableRegion>
        </>
      )}
      {modal === 'new' && (
        <ActionDialog
          motion
          title="Create academic term"
          confirm="Create draft"
          onDismiss={close}
          onSubmit={async (form) => {
            const parsed = CreateAcademicTermSchema.safeParse({
              name: String(form.get('name')).trim(),
              code: String(form.get('code')).trim(),
              startDate: new Date(String(form.get('start'))).toISOString(),
              endDate: new Date(String(form.get('end'))).toISOString(),
            });
            if (!parsed.success) throw new Error(parsed.error.issues[0]?.message);
            await apiClient.post('/admin/terms', parsed.data);
            setMessage('Draft term created.');
            reload();
          }}
        >
          <Input id="name" name="name" label="Term name" required minLength={3} maxLength={100} />
          <Input
            id="code"
            name="code"
            label="Unique term code"
            required
            minLength={3}
            maxLength={50}
          />
          <Input type="date" name="start" id="start" label="Start date" required />
          <Input type="date" name="end" id="end" label="End date" required />
        </ActionDialog>
      )}
      {typeof modal === 'object' && (
        <ActionDialog
          motion
          title="Delete draft term?"
          confirm="Delete draft"
          onDismiss={close}
          onSubmit={async () => {
            await apiClient.delete('/admin/terms/' + modal.id);
            setMessage('Draft term deleted.');
            reload();
          }}
        >
          This will permanently delete {modal.name} ({modal.code}).
        </ActionDialog>
      )}
      {modal === 'rollover' && (
        <Rollover
          current={current}
          drafts={drafts}
          close={close}
          snapshot={snapshot}
          completed={() => {
            setMessage('Rollover complete.');
            reload();
          }}
        />
      )}
      {(modal === 'history' || archive) && (
        <Dialog
          label={archive ? 'Term snapshot' : 'Rollover history'}
          busy={view.closing}
          className={'max-w-3xl space-y-5 break-words ' + view.animation}
          onDismiss={view.dismiss}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">
              {archive ? 'Term snapshot' : 'Rollover history'}
            </h2>
            <Button variant="secondary" onClick={view.dismiss}>
              Close
            </Button>
          </div>
          {archive ? <Snapshot id={archive} /> : <History />}
        </Dialog>
      )}
    </>
  );
}
function History() {
  const { data, feedback } = useRecords<RolloverHistoryResponse>('/admin/rollover/history');
  if (!data) return feedback;
  if (!data.data.length) return <EmptyState title="No previous rollovers" />;
  return (
    <ol className="divide-y divide-border">
      {data.data.map((h) => (
        <li key={h.id} className="space-y-2 py-4">
          <h3 className="font-semibold">
            {h.fromTermCode || 'Initial term'} → {h.toTermCode} · {h.status}
          </h3>
          <p>
            {h.executedByName} · {new Date(h.executedAt).toLocaleString()}
          </p>
          <p>
            Roles closed {h.summary.outgoingRolesClosedCount ?? 0} · Roles created{' '}
            {h.summary.incomingRolesCreatedCount ?? 0} · Tasks archived{' '}
            {h.summary.tasksArchivedCount ?? 0}
          </p>
          {h.notes && <p>{h.notes}</p>}
        </li>
      ))}
    </ol>
  );
}
function Snapshot({ id }: { id: string }) {
  const { data, feedback } = useRecords<TermSnapshotResponse>('/admin/terms/' + id + '/snapshot');
  if (!data) return feedback;
  return (
    <>
      <h3 className="font-semibold">
        {data.termName} · {data.termCode}
      </h3>
      <p>
        Captured {new Date(data.capturedAt).toLocaleString()} {data.capturedByName}
      </p>
      <dl className="grid gap-3 sm:grid-cols-2">
        {Object.entries(data.metrics).map(([key, value]) => (
          <div className="flex justify-between gap-2 rounded-md bg-surface-raised p-3" key={key}>
            <dt className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="font-semibold">Archived roster ({data.rosterSnapshot.length})</h3>
      <ul className="divide-y divide-border">
        {data.rosterSnapshot.map((r, i) => (
          <li key={i} className="py-3">
            {r.memberName} · {r.roleName} {r.committeeName}
            <p className="text-sm text-text-muted">{r.memberEmail}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
