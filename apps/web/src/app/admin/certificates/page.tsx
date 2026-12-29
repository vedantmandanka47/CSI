'use client';
import { MotionInput } from '@/components/ui/motion-controls';
import { useState } from 'react';
import { OperationsPage, useRecords, ActionDialog } from '@/components/operations';
import { apiClient } from '@/lib/api-client';
import { readFile } from '@/components/workspace/assets';
import { Input, Select } from '@/components/ui/field';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/feedback';
type EventRow = {
  id: string;
  title: string;
  startsAt: string;
  awardsStarted: boolean;
  awardsEnabled: boolean;
};
type Rights = {
  president: boolean;
  head: boolean;
  lead: boolean;
  uploads: boolean;
  maxMB: number;
  delivery: boolean;
};
type Task = {
  id: string;
  name: string;
  version: number;
  guest: boolean;
  late: boolean;
  eligible: boolean;
  issued: boolean;
  delivered: boolean;
  stage: string;
};
const labels = {
  toggle: 'Change certificate availability',
  start: 'Start issuance',
  upload: 'Upload PDF',
  endorse: 'Approve design',
  approve: 'Approve and sign',
  return: 'Return for changes',
  retry: 'Retry',
  revoke: 'Revoke',
};
type Action = keyof typeof labels;
export default function Page() {
  return (
    <OperationsPage title="Certificate tasks">
      <Events />
    </OperationsPage>
  );
}
function Events() {
  const { data, feedback, reload } = useRecords<{ rights: Rights; events: EventRow[] }>('/awards');
  const [id, select] = useState('');
  if (!data) return feedback;
  const event = data.events.find((e) => e.id === id) ?? data.events[0];
  if (!event) return <Notice>No planned events yet.</Notice>;
  return (
    <>
      <Select
        id="award-event"
        label="Event"
        value={event.id}
        onChange={(e) => select(e.target.value)}
      >
        {data.events.map((e) => (
          <option key={e.id} value={e.id}>
            {e.title} · {new Date(e.startsAt).toLocaleDateString()}
          </option>
        ))}
      </Select>
      <Queue key={event.id} event={event} rights={data.rights} reload={reload} />
    </>
  );
}
function Queue({
  event,
  rights: r,
  reload,
}: {
  event: EventRow;
  rights: Rights;
  reload: () => void;
}) {
  const path = '/awards/' + event.id;
  const { data, feedback } = useRecords<{ eligible: number; tasks: Task[] }>(path);
  const [dialog, open] = useState<{ action: Action; row?: Task }>();
  if (!data) return feedback;
  const { eligible, tasks } = data;
  const { awardsStarted: started, awardsEnabled: enabled } = event;
  const done = tasks.filter(
    (t) => t.eligible && t.issued && t.delivered && t.stage === 'issued',
  ).length;
  function button(action: Action, row?: Task, label?: string) {
    return (
      <Button
        variant={action === 'revoke' ? 'secondary' : 'primary'}
        onClick={() => open({ action, row })}
      >
        {label ?? labels[action]}
      </Button>
    );
  }
  return (
    <>
      <Card className="certificate-overview space-y-3">
        <h2 className="text-xl font-bold">
          {started
            ? done === eligible && eligible > 0
              ? 'Complete'
              : 'Issuance in progress'
            : enabled
              ? 'Certificates enabled'
              : 'Certificates off'}
        </h2>
        <p>
          {done} of {eligible} eligible attendees received a signed PDF.
        </p>
        {started && <p>Issuance has started. The event setting is locked.</p>}
        {!r.delivery && <Notice>Email delivery is paused.</Notice>}
        <div className="flex flex-wrap gap-2">
          {r.president &&
            !started &&
            button('toggle', undefined, enabled ? 'Disable certificates' : 'Enable certificates')}
          {r.president && !started && enabled && eligible > 0 && button('start')}
          <Button variant="secondary" onClick={reload}>
            Refresh tasks
          </Button>
        </div>
      </Card>
      {tasks.map((row) => {
        const draft = ['design', 'leadership', 'approved'].includes(row.stage);
        const review = (row.stage === 'design' && r.head) || (row.stage === 'leadership' && r.lead);
        return (
          <Card key={row.id} className="certificate-row space-y-3 break-words">
            <h3 className="font-bold">
              {row.name} · {row.guest ? 'Guest' : 'Member'}
              {row.late ? ' · Late check-in' : ''}
            </h3>
            <p>
              {row.eligible
                ? row.stage === 'design'
                  ? 'Design review'
                  : row.stage === 'leadership'
                    ? 'Leadership review'
                    : row.stage === 'approved'
                      ? 'Signing pending'
                      : row.stage === 'waiting'
                        ? 'Awaiting artwork'
                        : row.stage === 'revoked'
                          ? 'Revoked'
                          : 'Issued'
                : 'Attendance withdrawn'}
              {row.issued && !row.delivered ? ' · Email pending' : ''}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {draft && (
                <a
                  className="text-primary underline"
                  href={'/api/awards/work/' + row.id + '/draft'}
                >
                  Download draft
                </a>
              )}
              {row.issued && (
                <a
                  className="text-primary underline"
                  href={'/api/awards/work/' + row.id + '/signed'}
                >
                  Download signed PDF
                </a>
              )}
              {row.eligible &&
                r.uploads &&
                button('upload', row, row.issued ? 'Upload correction' : 'Upload PDF')}
              {row.eligible &&
                review &&
                button(row.stage === 'design' ? 'endorse' : 'approve', row)}
              {row.eligible && review && button('return', row)}
              {(r.head || r.lead) &&
                row.eligible &&
                (row.stage === 'approved' || (row.issued && !row.delivered)) &&
                button('retry', row)}
              {(r.head || r.lead) && row.issued && button('revoke', row)}
            </div>
          </Card>
        );
      })}
      {dialog && (
        <ActionDialog
          title={labels[dialog.action]}
          confirm={labels[dialog.action]}
          onDismiss={() => open(undefined)}
          onSubmit={async (f) => {
            const file = f.get('file') as File | null;
            if (file && file.size > r.maxMB * 1048576) throw Error('PDF exceeds the upload limit.');
            await apiClient.post(path, {
              action: dialog.action,
              id: dialog.row?.id,
              version: dialog.row?.version,
              file: file ? await readFile(file) : undefined,
              reason: f.get('reason'),
              enabled: !enabled,
            });
            reload();
          }}
        >
          <p>
            {event.title} {dialog.row?.name}
          </p>
          {dialog.action === 'toggle' && (
            <p>{enabled ? 'Disable' : 'Enable'} participation certificates for this event?</p>
          )}
          {dialog.action === 'start' && (
            <p>
              This locks the event setting and creates a task for every verified attendee. Late
              attendees will be added automatically.
            </p>
          )}
          {dialog.action === 'upload' && (
            <>
              <Input
                id="file"
                name="file"
                type="file"
                label={'Unsigned PDF up to ' + r.maxMB + ' MB'}
                required
                accept="application/pdf"
              />
              <p>Use finished artwork without form fields. Each upload restarts both approvals.</p>
            </>
          )}
          {['approve', 'endorse'].includes(dialog.action) && (
            <label>
              <MotionInput type="checkbox" required /> I checked this version and the recipient. Final
              approval signs and releases it, replacing any previous issue.
            </label>
          )}
          {['return', 'revoke'].includes(dialog.action) && (
            <Input
              id="reason"
              label="Reason"
              name="reason"
              minLength={3}
              maxLength={500}
              required
            />
          )}
        </ActionDialog>
      )}
    </>
  );
}
