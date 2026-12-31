'use client';
import { useEffect, useState } from 'react';
import { Preferences } from '@/components/personal-home';
import { PermissionCode } from '@csi/shared';
import { Notice, Progress } from '@/components/ui/feedback';
import { useAuth } from '@/components/auth-context';
import { Button, ButtonLink } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Card } from '@/components/ui/card';
import { apiClient, ApiError } from '@/lib/api-client';

type Account = {
  backupEmail: string | null;
  sessions: {
    id: string;
    current: boolean;
    userAgent: string | null;
    createdAt: string;
    expiresAt: string;
  }[];
};
const load = () => apiClient.get<Account>('/auth/account', { cache: 'no-store' });
export default function AccountPage() {
  const { user, isLoading } = useAuth();
  return (
    <div className="public-feedback member-feedback mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-7">
      <ButtonLink href="/dashboard" variant="secondary" size="sm">
        Dashboard
      </ButtonLink>
      <h1 className="font-display text-3xl font-bold">Account security</h1>
      {isLoading ? (
        'Checking session…'
      ) : user ? (
        <div key={user.id} className="security-panels grid items-start gap-4 lg:grid-cols-2">
          {user.permissions.includes(PermissionCode.SELF_DASHBOARD) && <Preferences />}
          <Settings />
        </div>
      ) : (
        <ButtonLink href="/login" variant="secondary" size="sm">
          Sign in to manage your account
        </ButtonLink>
      )}
    </div>
  );
}

function Settings() {
  const [account, setAccount] = useState<Account>();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [action, setAction] = useState('');
  const [busy, setBusy] = useState(false);
  const sessionAction = action.startsWith('/auth/sessions/');
  const feedback = error ? (
    <Notice error>{error}</Notice>
  ) : message ? (
    <Notice>{message}</Notice>
  ) : null;
  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (active) setAccount(data);
      })
      .catch(() => {
        if (active) setError('Unable to load your account. Refresh to retry.');
      });
    return () => {
      active = false;
    };
  }, []);
  async function submit(path: string, body: unknown) {
    if (busy) return;
    setAction(path);
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await apiClient.post<{ message: string }>(path, body);
      if (path === '/auth/backup') setPending(true);
      else {
        if (path === '/auth/backup/verify') setPending(false);
        try {
          setAccount(await load());
        } catch {
          setError(res.message + ' Refresh the page to see the updated account.');
          return;
        }
      }
      setMessage(res.message);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Request failed. Please retry.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {!account && (feedback ?? <Progress label="Loading account…" />)}
      {account && (
        <>
          <Card className="space-y-4">
            <h2 className="text-xl font-semibold">Recovery email</h2>
            <p className="break-words text-sm">
              {account.backupEmail
                ? 'Verified · ' + account.backupEmail
                : 'Optional and recommended if you lose access to your primary inbox.'}
            </p>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const body = Object.fromEntries(new FormData(form));
                void submit(pending ? '/auth/backup/verify' : '/auth/backup', body);
              }}
            >
              {pending ? (
                <Input
                  key="code"
                  name="code"
                  id="code"
                  label="Six-digit verification code"
                  pattern="[0-9]{6}"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
              ) : (
                <>
                  <Input
                    id="backup"
                    name="email"
                    type="email"
                    label={account.backupEmail ? 'New recovery email' : 'Backup email'}
                    required
                  />
                  <Input
                    id="password"
                    name="password"
                    label="Current password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </>
              )}
              {!sessionAction && feedback}
              <Button
                type="submit"
                disabled={busy}
                isLoading={busy && !sessionAction}
                loadingText={pending ? 'Verifying…' : 'Sending…'}
              >
                {pending ? 'Verify address' : 'Send verification code'}
              </Button>
              {pending && (
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    setPending(false);
                    setMessage('');
                    setError('');
                  }}
                >
                  Start over
                </Button>
              )}
            </form>
          </Card>
          <Card className="space-y-4">
            <h2 className="text-xl font-semibold">Active sessions</h2>
            <p className="text-sm">Use Sign out to end your current session.</p>
            {sessionAction && !account.sessions.some((s) => action.includes(s.id)) && feedback}
            <ul className="divide-y divide-control">
              {account.sessions.map((s) => (
                <li key={s.id} className="space-y-2 py-4">
                  <h3 className="font-semibold">{s.current ? 'This device' : 'Other session'}</h3>
                  <p className="break-words text-sm text-text-muted">
                    {s.userAgent || 'Unknown device'}
                  </p>
                  <p className="text-sm">Signed in {new Date(s.createdAt).toLocaleString()}</p>
                  {!s.current && (
                    <>
                      {action.includes(s.id) && feedback}
                      <Button
                        isLoading={busy && action.includes(s.id)}
                        loadingText="Ending session…"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void submit('/auth/sessions/' + s.id + '/revoke', {})}
                      >
                        End session
                      </Button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </>
  );
}
