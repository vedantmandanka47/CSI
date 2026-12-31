'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  AttendanceMethod,
  AttendanceStatus,
  PermissionCode,
  type AttendanceRecord,
  type AttendanceSyncOperationInput,
} from '@csi/shared';
import { useAuth } from '@/components/auth-context';
import { QrCamera } from '@/components/member/qr-camera';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select, Textarea } from '@/components/ui/field';
import { Notice, RetryPanel, EmptyState } from '@/components/ui/feedback';
import { SectionHeader } from '@/components/ui/section-header';
import { apiClient, ApiError } from '@/lib/api-client';
import {
  clearSyncedOperations,
  enqueueOfflineOperation,
  getAllQueuedOperations,
  syncPendingOperations,
  type QueuedAttendanceOperation,
} from '@/lib/offline-queue';
import { memberDate } from '@/lib/member-records';

type Session = { id: string; name: string; starts_at: string; event_title: string };
type Feedback = { queued?: boolean; error?: boolean; message: string };

export default function ScannerPage() {
  const { user, isLoading } = useAuth();
  return (
    <div className="member-feedback public-feedback mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-7">
      <SectionHeader as="h1" title="Attendance scanner" />
      {isLoading ? (
        <p role="status">Checking permissions…</p>
      ) : !user ? (
        <ButtonLink href="/login">Sign in</ButtonLink>
      ) : !user.permissions.includes(PermissionCode.ATTENDANCE_TAKE) ? (
        <Notice error>You need attendance permission to use this scanner.</Notice>
      ) : (
        <Station
          key={user.id}
          operator={user.id}
          manage={user.permissions.includes(PermissionCode.ATTENDANCE_MANAGE)}
        />
      )}
    </div>
  );
}

function Station({ operator, manage }: { operator: string; manage: boolean }) {
  const [online, setOnline] = useState(true);
  const [sessions, setSessions] = useState<Session[]>();
  const [session, setSession] = useState('');
  const [sessionError, setSessionError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [method, setMethod] = useState<AttendanceMethod>(AttendanceMethod.QR_SCAN);
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const [queue, setQueue] = useState<QueuedAttendanceOperation[]>([]);
  const [syncInfo, setSyncInfo] = useState<Feedback>();
  const [syncing, setSyncing] = useState(false);
  const [storageError, setStorageError] = useState(false);
  // Cache the decoder while online so the first scan can work after a disconnect.
  useEffect(() => {
    if (online) void import('jsqr').catch(() => undefined);
  }, [online]);
  useEffect(() => {
    setCamera(false);
    setFeedback(undefined);
  }, [session]);
  const qr = method === AttendanceMethod.QR_SCAN;
  const manual = method === AttendanceMethod.MANUAL;
  const pending = queue.filter((item) => item.queue_status === 'pending').length;
  const refreshQueue = useCallback(async () => {
    try {
      setQueue(await getAllQueuedOperations(operator));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [operator]);
  const sync = useCallback(async () => {
    setSyncInfo(undefined);
    setSyncing(true);
    try {
      const result = await syncPendingOperations(operator);
      if (result)
        setSyncInfo({
          error: !!(result.conflict_count || result.rejected_count),
          message: `${result.synced_count} synced · ${result.conflict_count} conflicts · ${result.rejected_count} rejected`,
        });
    } catch {
      setSyncInfo({
        error: true,
        message: 'Unable to sync. Pending records remain on this device.',
      });
    } finally {
      await refreshQueue();
      setSyncing(false);
    }
  }, [operator, refreshQueue]);
  useEffect(() => {
    function reconnect() {
      setFeedback((prev) => (prev?.queued ? undefined : prev));
      setOnline(true);
      void sync();
      setRefresh((n) => n + 1);
    }
    function disconnect() {
      setOnline(false);
    }
    setOnline(navigator.onLine);
    if (navigator.onLine) void sync();
    else void refreshQueue();
    window.addEventListener('online', reconnect);
    window.addEventListener('offline', disconnect);
    return () => {
      window.removeEventListener('online', reconnect);
      window.removeEventListener('offline', disconnect);
    };
  }, [sync, refreshQueue]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setSessionError(false);
    apiClient
      .get<{ data: Session[] }>('/attendance/sessions', { signal, cache: 'no-store' })
      .then(({ data }) => {
        if (signal.aborted) return;
        setSessions(data);
        // A closed session must never silently redirect a running scan to a different event.
        setSession((current) =>
          data.some((s) => s.id === current)
            ? current
            : !current && data.length === 1
              ? data[0]!.id
              : '',
        );
      })
      .catch(() => {
        if (!signal.aborted) setSessionError(true);
      });
    return () => controller.abort();
  }, [refresh]);

  async function submit(payload: string, member?: string) {
    if (lock.current || !session) return;
    if (!window.isSecureContext || !crypto.randomUUID) {
      setFeedback({ error: true, message: 'Open the scanner over HTTPS for secure check-in.' });
      return;
    }
    if (
      qr &&
      !/^csi_guest\.[a-f0-9]{64}$/.test(payload) &&
      !/^csi_pass\.[\w-]+\.[\w-]+$/.test(payload)
    ) {
      setFeedback({ error: true, message: 'Use a member ID or guest pass QR code.' });
      return;
    }
    const op: AttendanceSyncOperationInput = {
      session_id: session,
      method,
      payload,
      member_id: member,
      client_uuid: crypto.randomUUID(),
      client_marked_at: new Date().toISOString(),
    };
    lock.current = true;
    setBusy(true);
    setFeedback(undefined);
    try {
      if (navigator.onLine) {
        const body = qr
          ? { qr_token: payload }
          : manual
            ? { member_id: member, notes: payload }
            : { member_id: member, totp_code: payload };
        const { data } = await apiClient.post<{ data: AttendanceRecord }>(
          '/attendance/check-in/' + (qr ? 'qr' : manual ? 'manual' : 'totp'),
          { ...body, session_id: session, client_uuid: op.client_uuid },
        );
        if (data?.status !== AttendanceStatus.VERIFIED) {
          setFeedback({
            error: true,
            message:
              data?.status === AttendanceStatus.FLAGGED_CONFLICT
                ? 'Registration mismatch. Saved for review.'
                : 'Check-in could not be confirmed. Review attendance before retrying.',
          });
          return;
        }
        setFeedback({
          message:
            'Attendance verified' + (data.member_name ? ' for ' + data.member_name : '') + '.',
        });
        return;
      }
      throw new TypeError('offline');
    } catch (err) {
      if (err instanceof ApiError) {
        setFeedback({
          error: true,
          message:
            err.status === 409 ? 'Attendance already recorded for this session.' : err.message,
        });
        return;
      }
      if (manual || !(err instanceof TypeError)) {
        setFeedback({
          error: true,
          message: 'Check-in not confirmed. Check the connection and retry.',
        });
        return;
      }
      try {
        setSyncInfo(undefined);
        const added = await enqueueOfflineOperation(operator, op);
        setFeedback({
          message: added
            ? 'Saved on this device. Attendance is pending server verification.'
            : 'This check-in is already queued.',
          queued: true,
          error: !added,
        });
        await refreshQueue();
      } catch {
        setFeedback({ error: true, message: 'Could not save this check-in. Reconnect and retry.' });
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="scan-station grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface px-5 py-4">
          <p role="status" className="font-semibold">
            {online ? 'Online' : 'Offline'} · {pending} pending
          </p>
          {manage && (
            <ButtonLink href="/admin/attendance" size="sm" variant="secondary">
              Manage sessions
            </ButtonLink>
          )}
        </div>
        {!online && (
          <p className="text-sm">
            Scans are saved locally until you reconnect. QR passes may expire before sync. Use a
            rotating code for longer outages.
          </p>
        )}
        {sessionError ? (
          <RetryPanel
            message="Could not load open sessions."
            onRetry={() => setRefresh((n) => n + 1)}
          />
        ) : !sessions ? (
          <p role="status">Loading open sessions…</p>
        ) : !sessions.length ? (
          <EmptyState title="No open sessions">
            <Button onClick={() => setRefresh((n) => n + 1)}>Refresh sessions</Button>
          </EmptyState>
        ) : (
          <Select
            label="Open session"
            id="session"
            value={session}
            disabled={busy || camera}
            onChange={(e) => {
              setSession(e.target.value);
              setFeedback(undefined);
            }}
          >
            <option value="">Choose a session</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.event_title} · {s.name} · {memberDate(s.starts_at)}
              </option>
            ))}
          </Select>
        )}
        {session && (
          <Card className="space-y-5">
            <Select
              id="method"
              label="Check-in method"
              value={method}
              disabled={busy}
              onChange={(e) => {
                setCamera(false);
                setMethod(e.target.value as AttendanceMethod);
                setFeedback(undefined);
              }}
            >
              <option value={AttendanceMethod.QR_SCAN}>QR scan</option>
              <option value={AttendanceMethod.ROTATING_CODE}>Rotating code</option>
              <option value={AttendanceMethod.MANUAL}>Manual check-in</option>
            </Select>
            {qr && (
              <>
                {camera && (
                  <QrCamera
                    key={session}
                    onScan={(token) => {
                      setCamera(false);
                      void submit(token);
                    }}
                    onError={(message) => {
                      setCamera(false);
                      setFeedback({ error: true, message });
                    }}
                  />
                )}
                <Button
                  className="w-full"
                  disabled={busy}
                  size="lg"
                  onClick={() => {
                    setFeedback(undefined);
                    setCamera(!camera);
                  }}
                >
                  {camera ? 'Stop camera' : 'Start camera'}
                </Button>
                <p className="text-sm text-text-muted">
                  Center one member ID in the frame. Scanning submits it immediately.
                </p>
              </>
            )}
            {!camera && (
              <form
                key={session + method}
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fields = new FormData(e.currentTarget);
                  const payload = String(fields.get('payload')).trim();
                  const member = fields.get('member')?.toString().trim();
                  if (!payload || (manual && payload.length < 3)) {
                    setFeedback({ error: true, message: 'Enter a valid value.' });
                    return;
                  }
                  e.currentTarget.reset();
                  void submit(payload, member);
                }}
              >
                {!qr && (
                  <Input
                    id="member"
                    name="member"
                    label="Member UUID"
                    required
                    pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
                    autoComplete="off"
                  />
                )}
                {manual ? (
                  <Textarea
                    required
                    id="notes"
                    name="payload"
                    label="Reason for manual check-in"
                    minLength={3}
                    maxLength={500}
                  />
                ) : (
                  <Input
                    id="payload"
                    name="payload"
                    label={qr ? 'Handheld scanner input' : 'Six-digit code'}
                    autoComplete="off"
                    required
                    type={qr ? 'password' : 'text'}
                    inputMode={qr ? 'text' : 'numeric'}
                    pattern={qr ? undefined : '[0-9]{6}'}
                  />
                )}
                {manual && !online && <p>Manual check-in requires a connection.</p>}
                <Button
                  type="submit"
                  className="w-full"
                  variant={qr ? 'secondary' : 'primary'}
                  isLoading={busy}
                  disabled={busy || (manual && !online)}
                >
                  Check in
                </Button>
              </form>
            )}
            {busy && <p role="status">Checking attendance…</p>}
            {feedback && (
              <div className="scan-result">
                {feedback.queued && !feedback.error ? (
                  <p className="rounded-xl bg-surface-raised p-4" role="status">
                    {feedback.message}
                  </p>
                ) : (
                  <Notice error={feedback.error}>{feedback.message}</Notice>
                )}
              </div>
            )}
          </Card>
        )}
      </div>
      <Card className="min-w-0 space-y-4">
        <h2 className="font-display text-xl font-semibold">Offline queue</h2>
        {storageError && (
          <Notice error>Device storage unavailable. Offline check-in cannot be saved.</Notice>
        )}
        {syncing && <p role="status">Syncing attendance…</p>}
        {syncInfo && <Notice error={syncInfo.error}>{syncInfo.message}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={syncing || !pending || !online || busy}
            isLoading={syncing}
            onClick={() => void sync()}
          >
            Sync now
          </Button>
          {queue.some((item) => item.queue_status === 'synced') && (
            <Button
              variant="secondary"
              disabled={syncing}
              onClick={() =>
                clearSyncedOperations(operator)
                  .then(refreshQueue)
                  .catch(() => setStorageError(true))
              }
            >
              Clear synced
            </Button>
          )}
        </div>
        {!!queue.length && (
          <details>
            <summary className="cursor-pointer rounded-xl bg-surface-raised p-3">
              Review {queue.length} records
            </summary>
            <ul className="divide-y divide-border">
              {queue.map((item) => (
                <li key={item.client_uuid} className="space-y-1 py-3 text-sm break-words">
                  <strong>{item.queue_status}</strong> · {item.method.replaceAll('_', ' ')} ·{' '}
                  {new Date(item.created_at_local).toLocaleString('en-IN')}
                  {item.reconcile_message && <p>{item.reconcile_message}</p>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </Card>
    </div>
  );
}
