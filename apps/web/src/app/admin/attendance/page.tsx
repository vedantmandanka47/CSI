'use client';
import { useState, useEffect } from 'react';
import { type AttendanceSession, AttendanceAudience, PermissionCode } from '@csi/shared';
import { useAuth } from '@/components/auth-context';
import { apiClient } from '@/lib/api-client';
import { interval, localInput } from '@/lib/schedule';
import { OperationsPage, ActionDialog, useRecords } from '@/components/operations';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Select } from '@/components/ui/field';
import { EmptyState, Notice } from '@/components/ui/feedback';
import { Pagination, TableRegion } from '@/components/ui/data-view';
import { formatEventDateTime } from '@/lib/utils';
import { Records } from './records';
export default function Attendance() {
  const { user } = useAuth();
  const oversight = user?.roles.some((r) => r === 'mentor' || r === 'faculty');
  return (
    <OperationsPage
      memberFeedback
      title="Attendance sessions"
      permission={oversight ? undefined : PermissionCode.ATTENDANCE_TAKE}
    >
      <Events />
    </OperationsPage>
  );
}
function Events() {
  const { user } = useAuth();
  const take = user?.permissions.includes(PermissionCode.ATTENDANCE_TAKE);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState('');
  const { data, feedback } = useRecords<{
    data: { title: string; id: string }[];
    meta: { total_pages: number };
  }>('/events?per_page=50&page=' + page);
  const id = selected || data?.data[0]?.id;
  return (
    <>
      {take && <ButtonLink href="/scanner">Open scanner</ButtonLink>}
      {feedback}
      {data &&
        (!data.data.length ? (
          <EmptyState title="No published events" />
        ) : (
          <>
            <Select
              label="Event"
              id="event"
              value={id}
              onChange={(e) => setSelected(e.target.value)}
            >
              {data.data.map((e) => (
                <option value={e.id} key={e.id}>
                  {e.title}
                </option>
              ))}
            </Select>
            <Pagination
              page={page}
              totalPages={data.meta.total_pages}
              disabled={false}
              onChange={(p) => {
                setPage(p);
                setSelected('');
              }}
            />
            {id && <Records key={'records' + id} id={id} />}
            {id && take && <Sessions key={id} eventId={id} />}
          </>
        ))}
    </>
  );
}
function Sessions({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  const manage = user?.permissions.includes(PermissionCode.ATTENDANCE_MANAGE);
  const path = '/events/' + eventId + '/attendance-sessions';
  const { data, feedback, reload } = useRecords<{ data: AttendanceSession[] }>(path);
  const [active, setActive] = useState('');
  const [dialog, setDialog] = useState<'new' | AttendanceSession>();
  const [message, setMessage] = useState('');
  const current = data?.data.find((s) => s.id === active) ?? data?.data[0];
  return (
    <>
      <div className="action-shelf flex flex-wrap gap-3">
        {manage && (
          <Button
            onClick={() => {
              setMessage('');
              setDialog('new');
            }}
          >
            Create session
          </Button>
        )}
        <Button
          variant="secondary"
          onClick={() => {
            setMessage('');
            reload();
          }}
        >
          Refresh sessions
        </Button>
      </div>
      {message && <Notice>{message}</Notice>}
      {feedback}
      {current && <SessionCode key={current.id} session={current} />}
      {data &&
        (!data.data.length ? (
          <EmptyState title="No sessions for this event" />
        ) : (
          <Card>
            <TableRegion label="Attendance sessions">
              <table className="review-table w-full md:min-w-[680px] text-left text-sm">
                <thead className="bg-surface-raised">
                  <tr>
                    {['Session', 'Audience', 'Verified', 'Status', 'Actions'].map((h) => (
                      <th className="p-3" scope="col" key={h}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.data.map((s) => (
                    <tr key={s.id}>
                      <th scope="row" className="p-3">
                        {s.name}
                        <p className="font-normal text-text-muted">
                          {formatEventDateTime(s.starts_at, s.ends_at)}
                        </p>
                      </th>
                      <td className="p-3">{s.audience}</td>
                      <td className="p-3">
                        <span className="md:hidden">Verified · </span>
                        {s.verified_count ?? 0}
                      </td>
                      <td className="p-3">
                        <Badge variant={s.is_open ? 'success' : 'default'}>
                          {s.is_open ? 'Open' : 'Closed'}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-pressed={s.id === current?.id}
                            onClick={() => setActive(s.id)}
                          >
                            View
                          </Button>
                          {manage && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setMessage('');
                                setDialog(s);
                              }}
                            >
                              {s.is_open ? 'Close' : 'Open'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableRegion>
          </Card>
        ))}
      {manage && dialog && (
        <ActionDialog
          motion
          title={
            dialog === 'new'
              ? 'Create attendance session'
              : (dialog.is_open ? 'Close ' : 'Open ') + dialog.name + '?'
          }
          confirm={dialog === 'new' ? 'Create session' : 'Confirm'}
          onDismiss={() => setDialog(undefined)}
          onSubmit={async (form) => {
            let result: { data: AttendanceSession };
            if (dialog === 'new') {
              const { start, end } = interval(form);
              result = await apiClient.post(path, {
                name: form.get('name'),
                audience: form.get('audience'),
                starts_at: start,
                ends_at: end,
                is_open: true,
              });
            } else
              result = await apiClient.post('/attendance/sessions/' + dialog.id + '/toggle', {});
            setActive(result.data.id);
            setMessage(
              result.data.name + (result.data.is_open ? ' is now open.' : ' is now closed.'),
            );
            reload();
          }}
        >
          {dialog === 'new' ? (
            <>
              <Input
                id="name"
                name="name"
                required
                minLength={2}
                maxLength={100}
                label="Session name"
              />
              <Select id="audience" name="audience" label="Eligible audience">
                {Object.values(AttendanceAudience).map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
              <Input
                id="start"
                name="start"
                type="datetime-local"
                label="Starts (local time)"
                required
                defaultValue={localInput(new Date())}
              />
              <Input
                id="end"
                name="end"
                type="datetime-local"
                label="Ends (local time)"
                required
                defaultValue={localInput(new Date(Date.now() + 7200000))}
              />
            </>
          ) : (
            <p>
              {dialog.is_open
                ? 'Stop accepting live check-ins for this session.'
                : 'Allow live check-ins for this session.'}
            </p>
          )}
        </ActionDialog>
      )}
    </>
  );
}
function SessionCode({ session }: { session: AttendanceSession }) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const step = session.totp_step_seconds || 30;
  useEffect(() => {
    if (!session.is_open) return;
    const timer = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, [session.is_open]);
  const { data, feedback } = useRecords<{ data: AttendanceSession }>(
    session.is_open
      ? '/attendance/sessions/' + session.id + '?period=' + Math.floor(now / step)
      : '',
  );
  return (
    <Card className="session-display space-y-3 text-center">
      <h2 className="font-display text-xl font-bold">{session.name}</h2>
      {feedback}
      {data?.data.is_open ? (
        <>
          <p>Rotating code</p>
          <p className="font-mono text-4xl font-bold tracking-widest tabular-nums">
            {data.data.current_totp_code}
          </p>
          <p className="text-sm text-text-muted">
            Refreshes in {step - (now % step)} seconds · {data.data.verified_count ?? 0} verified
          </p>
        </>
      ) : (
        !feedback && <p>Session closed</p>
      )}
    </Card>
  );
}
