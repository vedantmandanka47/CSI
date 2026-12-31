'use client';
import { useEffect, useState } from 'react';
import { type DriveWindow, PermissionCode } from '@csi/shared';
import { apiClient } from '@/lib/api-client';
import { driveState, interval, localInput } from '@/lib/schedule';
import { OperationsPage, ActionDialog, useRecords } from '@/components/operations';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/field';
import { Notice } from '@/components/ui/feedback';
export default function Drives() {
  return (
    <OperationsPage
      memberFeedback
      title="Recruitment windows"
      permission={PermissionCode.DRIVE_TOGGLE}
    >
      <ButtonLink href="/admin/payments" variant="secondary">
        Configure membership fees and GPay before opening
      </ButtonLink>
      <Windows />
    </OperationsPage>
  );
}

function Windows() {
  const { data, feedback, reload } = useRecords<{ data: DriveWindow[] }>('/admin/drives');
  const [edit, setEdit] = useState<{ type: string; drive?: DriveWindow; toggle?: boolean }>();
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <p className="text-text-muted">
        A drive is open only when enabled and within its scheduled dates. Times use{' '}
        {Intl.DateTimeFormat().resolvedOptions().timeZone}.
      </p>
      {feedback}
      {message && <Notice>{message}</Notice>}
      {data && !data.data.some((d) => d.type === 'membership') && (
        <Button
          onClick={() => {
            setMessage('');
            setEdit({ type: 'membership' });
          }}
        >
          Create membership window
        </Button>
      )}
      {data?.data.map((d) => {
        const status = driveState(d, now);
        return (
          <Card
            key={d.id}
            className="drive-record flex flex-wrap items-center justify-between gap-5"
          >
            <div className="min-w-0 space-y-2 break-words">
              <h2 className="font-display text-xl font-semibold capitalize">{d.type} drive</h2>
              <Badge variant={status === 'Open' ? 'success' : 'default'}>{status}</Badge>
              <p className="text-sm tabular-nums">
                {new Date(d.opens_at).toLocaleString()} – {new Date(d.closes_at).toLocaleString()}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setMessage('');
                  setEdit({ type: d.type, drive: d });
                }}
              >
                Edit dates
              </Button>
              <Button
                onClick={() => {
                  setMessage('');
                  setEdit({ type: d.type, drive: d, toggle: true });
                }}
              >
                {d.is_open ? 'Disable' : 'Enable'}
              </Button>
            </div>
          </Card>
        );
      })}
      {edit && (
        <ActionDialog
          motion
          title={
            (edit.toggle
              ? edit.drive?.is_open
                ? 'Disable '
                : 'Enable '
              : edit.drive
                ? 'Edit '
                : 'Create ') +
            edit.type +
            ' drive'
          }
          confirm={
            edit.toggle
              ? edit.drive?.is_open
                ? 'Disable drive'
                : 'Enable drive'
              : edit.drive
                ? 'Save dates'
                : 'Create disabled drive'
          }
          onDismiss={() => setEdit(undefined)}
          onSubmit={async (form) => {
            if (edit.toggle) {
              await apiClient.post('/admin/drives/' + encodeURIComponent(edit.type), {
                is_open: !edit.drive?.is_open,
              });
            } else {
              const { start, end } = interval(form);
              await apiClient.post('/admin/drives', {
                type: edit.type,
                opens_at: start,
                closes_at: end,
                is_open: edit.drive?.is_open ?? false,
              });
            }
            setMessage(
              edit.toggle
                ? edit.drive?.is_open
                  ? 'Drive disabled.'
                  : 'Drive enabled for the scheduled window.'
                : edit.drive
                  ? 'Drive dates updated.'
                  : 'Drive created and disabled.',
            );
            reload();
          }}
        >
          {edit.drive && (
            <p className="rounded-xl bg-surface-raised p-4 tabular-nums">
              Current schedule · {new Date(edit.drive.opens_at).toLocaleString()} –{' '}
              {new Date(edit.drive.closes_at).toLocaleString()} (
              {Intl.DateTimeFormat().resolvedOptions().timeZone})
            </p>
          )}
          {edit.toggle ? (
            <p>
              {edit.drive?.is_open
                ? 'Disable recruitment for this drive?'
                : 'Enable recruitment during the scheduled window?'}
            </p>
          ) : (
            <>
              <Input
                type="datetime-local"
                step={1}
                name="start"
                id="start"
                label="Opens"
                required
                defaultValue={edit.drive && localInput(edit.drive.opens_at, true)}
              />
              <Input
                type="datetime-local"
                step={1}
                name="end"
                id="end"
                label="Closes"
                required
                defaultValue={edit.drive && localInput(edit.drive.closes_at, true)}
              />
              {!edit.drive && (
                <p>New windows start disabled. Enable the drive when you’re ready.</p>
              )}
            </>
          )}
        </ActionDialog>
      )}
    </>
  );
}
