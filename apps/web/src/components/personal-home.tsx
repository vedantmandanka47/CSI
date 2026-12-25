'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from './auth-context';
import { useRecords } from './operations';
import { apiClient } from '@/lib/api-client';
import { money } from './membership';
import { Card } from './ui/card';
import { Notice } from './ui/feedback';
import { Input, Select, Textarea } from './ui/field';
import { Button, ButtonLink } from './ui/button';
import { memberDate } from '@/lib/member-records';

type Announcement = {
  id: string;
  title: string;
  body: string;
  expiresAt: string;
  audience: string;
};
type Home = {
  awardsAccess?: boolean;
  awards?: { id: string; event: { title: string } }[];
  achievements?: { id: string; title: string; date: string; skills: string[] }[];
  schedule?: { id: string; message: string }[];
  reviews?: { id: string; title: string; committee: { code: string; name: string } }[];
  email: boolean;
  feed: boolean;
  canPublish: boolean;
  managed: Omit<Announcement, 'body'>[];
  notices: Announcement[];
  tasks: {
    id: string;
    title: string;
    priority: string;
    dueDate: string | null;
    overdue?: boolean;
    committee: { name: string; code: string };
  }[];
  payments?: number;
  refunds?: number;
  decisions?: number;
  driveOpen?: boolean;
  available?: number;
  reserved?: number;
};
const audiences: Record<string, string> = {
  all: 'Everyone with dashboard access',
  member: 'Members',
  core: 'Heads',
  subcore: 'Executives',
  treasurer: 'Treasurer',
  vp: 'Vice President',
  faculty: 'Faculty Advisors',
  mentor: 'Mentors',
};
const path = '/me/home';

function useChanges(reload: () => void) {
  const [result, setResult] = useState({ message: '', error: false });
  const [busy, setBusy] = useState(false);
  async function save(route: string, body: unknown, message: string) {
    if (busy) return;
    setBusy(true);
    try {
      const response = await apiClient.post<{ failed?: number }>(path + route, body);
      setResult({
        message: response.failed
          ? message + ' Email alerts failed for ' + response.failed + ' recipients.'
          : message,
        error: !!response.failed,
      });
      reload();
    } catch (e) {
      setResult({ message: e instanceof Error ? e.message : 'Try again.', error: true });
    } finally {
      setBusy(false);
    }
  }
  return {
    save,
    busy,
    notice: result.message ? <Notice error={result.error}>{result.message}</Notice> : null,
  };
}

export function Preferences() {
  const { data, feedback, reload } = useRecords<Home>(path);
  const { save, busy, notice } = useChanges(reload);
  if (!data) return feedback;
  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-bold">Notification preferences</h2>
      {notice}
      <p>
        Account security and membership notices always stay on. You can open the announcements inbox
        even when updates are hidden on Home.
      </p>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void save(
            '/preferences',
            { email: f.has('email'), feed: f.has('feed') },
            'Preferences saved.',
          );
        }}
      >
        <label className="block">
          <input name="feed" type="checkbox" defaultChecked={data.feed} /> Show announcements on
          Home
        </label>
        <label className="block">
          <input name="email" type="checkbox" defaultChecked={data.email} /> Email me about
          announcements
        </label>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>
            Save notifications
          </Button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() =>
              save('/preferences', { feed: null, email: null }, 'Branch defaults restored.')
            }
          >
            Use branch defaults
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function PersonalHome() {
  const { user } = useAuth();
  const { data, feedback, reload, refresh: refreshData } = useRecords<Home>(path);
  const { save, busy, notice } = useChanges(reload);
  const [inbox, showInbox] = useState(false);
  useEffect(() => {
    showInbox(new URLSearchParams(window.location.search).has('inbox'));
  }, []);
  useEffect(() => {
    if (!data) return;
    const expires = [...data.notices, ...data.managed].map((n) => Date.parse(n.expiresAt));
    const timer = window.setTimeout(
      refreshData,
      Math.max(500, Math.min(60000, Math.min(...expires) - Date.now() + 50)),
    );
    const refresh = () => {
      if (!document.hidden) refreshData();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [data, refreshData]);
  if (!data) return feedback;
  const work = user?.roles.some((role) =>
    ['president', 'vp', 'core', 'subcore', 'committee'].includes(role),
  );
  return (
    <>
      {data.available !== undefined && (
        <Card className="space-y-4">
          <h2 className="font-display text-xl font-bold">
            {data.reserved === undefined ? 'Membership income' : 'Officer overview'}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Object.entries({
              'Ready for approval': data.decisions,
              'Awaiting payment': data.payments,
              'Refunds due': data.refunds,
              'Approved fees': money(data.available),
              Reserved: data.reserved !== undefined ? money(data.reserved) : undefined,
              'Membership drive':
                data.driveOpen === undefined ? undefined : data.driveOpen ? 'Open' : 'Closed',
            }).map(
              ([label, value]) =>
                value !== undefined && (
                  <div key={label} className="break-words rounded-md bg-surface-raised p-3">
                    <p className="text-xs text-text-muted">{label}</p>
                    <p className="mt-1 text-lg font-semibold">{value}</p>
                  </div>
                ),
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {data.reserved !== undefined && (
              <ButtonLink href="/admin/payments">Review payments</ButtonLink>
            )}
            {data.decisions !== undefined && (
              <ButtonLink variant="secondary" href="/admin/members">
                Member records
              </ButtonLink>
            )}
            {user?.roles.includes('president') && (
              <ButtonLink variant="secondary" href="/admin/settings">
                President settings
              </ButtonLink>
            )}
          </div>
        </Card>
      )}
      <nav
        aria-label="Dashboard sections"
        className="flex flex-wrap gap-x-5 gap-y-3 font-semibold text-primary"
      >
        <Link href="/dashboard">Home</Link>
        {work && <a href="#work">My work</a>}
        <Link href="/events">Events</Link>
        {(user?.permissions.includes('attendance.take') ||
          user?.roles.some((r) => r === 'faculty' || r === 'mentor')) && (
          <Link href="/admin/attendance">Attendance</Link>
        )}
        {user?.roles.some((role) =>
          ['president', 'vp', 'treasurer', 'faculty', 'mentor'].includes(role),
        ) && <Link href="/admin/finance">Branch finances</Link>}
        {user?.roles.some((role) => ['vp', 'president'].includes(role)) && (
          <Link href="/admin/handover">Annual handover</Link>
        )}
        {user?.roles.some((role) => ['core', 'president', 'faculty', 'vp'].includes(role)) && (
          <Link href="/admin/event-planning">Event planning</Link>
        )}
        {work && <Link href="/workspaces">Committees</Link>}
        <Link href="/account">More</Link>
        {(work || user?.roles.some((role) => role === 'mentor' || role === 'faculty')) && (
          <Link href="/documents">Event documents</Link>
        )}
        {data.awardsAccess && <Link href="/admin/certificates">Certificate tasks</Link>}
      </nav>
      {!!data.awards?.length && (
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-bold">My certificates</h2>
          {data.awards.map((a) => (
            <a
              className="block break-words text-primary underline"
              href={'/api/awards/mine/' + a.id}
              key={a.id}
            >
              {a.event.title} · Download PDF
            </a>
          ))}
          <Link className="block text-sm underline" href="/verify">
            Verify a signed PDF
          </Link>
        </Card>
      )}
      {data.achievements && (
        <Card className="space-y-4 break-words">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold">Attendance and skills</h2>
            <span className="rounded-full bg-surface-raised px-3 py-1 text-sm font-semibold">
              {data.achievements.length} {data.achievements.length === 1 ? 'event' : 'events'}{' '}
              attended
            </span>
          </div>
          {data.achievements.length ? (
            <>
              <p className="text-sm text-text-muted">
                Each event counts once across all sessions and membership renewals.
              </p>
              <ol
                aria-label="Verified events"
                className="max-h-96 divide-y overflow-auto"
                tabIndex={0}
              >
                {data.achievements.map((event) => (
                  <li key={event.id} className="space-y-2 py-4">
                    <p className="text-sm text-text-muted">{event.date}</p>
                    <h3 className="font-semibold">{event.title}</h3>
                    <p className="text-sm">Skills covered by the event</p>
                    {event.skills.length ? (
                      <ul className="flex flex-wrap gap-2">
                        {event.skills.map((skill) => (
                          <li
                            className="max-w-full rounded-lg bg-surface-raised px-3 py-1 text-sm"
                            key={skill}
                          >
                            {skill}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-text-muted">None announced</p>
                    )}
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p>Your first event will appear here after a verified check-in.</p>
          )}
        </Card>
      )}
      {(data.feed || inbox) && data.schedule?.map((n) => <Notice key={n.id}>{n.message}</Notice>)}
      {work && (
        <section id="work">
          <Card className="space-y-3">
            <h2 className="text-xl font-bold">My work</h2>
            {!!data.reviews?.length && (
              <section className="space-y-3">
                <h3 className="font-semibold">Awaiting review</h3>
                {data.reviews.map((t) => (
                  <Link
                    key={t.id}
                    className="block break-words font-medium text-primary"
                    href={'/workspaces/' + encodeURIComponent(t.committee.code)}
                  >
                    {t.committee.name} · {t.title}
                  </Link>
                ))}
              </section>
            )}
            {data.tasks.length ? (
              data.tasks.map((t) => (
                <Link
                  key={t.id}
                  className="block break-words border-t border-border py-3"
                  href={'/workspaces/' + encodeURIComponent(t.committee.code)}
                >
                  <strong>{t.title}</strong>
                  <p className="text-sm text-text-muted">
                    {t.committee.name} · {t.priority} priority{' '}
                    {t.overdue && <strong> · Overdue</strong>}
                    {t.dueDate ? ' · Due ' + memberDate(t.dueDate) : ''}
                  </p>
                </Link>
              ))
            ) : (
              <p>No open assignments.</p>
            )}
          </Card>
        </section>
      )}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Announcements</h2>
          <Link className="text-sm font-semibold underline" href="/account">
            Notification preferences
          </Link>
        </div>
        {notice}
        {!data.feed && !inbox ? (
          <Button variant="secondary" onClick={() => showInbox(true)}>
            Open announcements inbox
          </Button>
        ) : data.notices.length ? (
          data.notices.map((n) => (
            <article key={n.id} className="space-y-2 break-words border-t border-border pt-3">
              <p className="text-xs text-text-muted">
                {audiences[n.audience]} · Until {new Date(n.expiresAt).toLocaleString()}
              </p>
              <h3 className="font-semibold">{n.title}</h3>
              <p className="whitespace-pre-wrap">{n.body}</p>
            </article>
          ))
        ) : (
          <p className="text-text-muted">No current announcements.</p>
        )}
        {data.canPublish && (
          <details className="space-y-4 border-t border-border pt-4">
            <summary className="cursor-pointer font-semibold">Manage announcements</summary>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void save(
                  '/announcements',
                  {
                    ...Object.fromEntries(f),
                    expiresAt: new Date(String(f.get('expiresAt'))).toISOString(),
                  },
                  'Announcement published.',
                );
              }}
            >
              <Select id="audience" name="audience" label="Audience" required defaultValue="">
                <option value="" disabled>
                  Choose one audience
                </option>
                {Object.entries(audiences).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
              <Input
                id="subject"
                name="title"
                label="Title"
                required
                minLength={2}
                maxLength={120}
              />
              <Textarea
                id="message"
                name="body"
                label="Message"
                required
                minLength={2}
                maxLength={3000}
              />
              <Input
                id="expires"
                name="expiresAt"
                type="datetime-local"
                label="Expires at (local time)"
                required
              />
              <p className="text-sm">
                For interviews, publish separately to Heads and Executives. Eligible recipients who
                allow email will receive a private sign-in link.
              </p>
              <Button type="submit" isLoading={busy}>
                Publish announcement
              </Button>
            </form>
            {data.managed.map((a) => (
              <div className="flex flex-wrap items-center justify-between gap-3" key={a.id}>
                <p className="break-words">
                  {a.title} · {audiences[a.audience]}
                </p>
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() =>
                    save('/announcements/' + a.id + '/withdraw', {}, 'Announcement withdrawn.')
                  }
                >
                  Withdraw
                </Button>
              </div>
            ))}
          </details>
        )}
      </Card>
    </>
  );
}

type InstallEvent = Event & { prompt: () => Promise<void> };
export function Install() {
  const [prompt, setPrompt] = useState<InstallEvent>();
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const show = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallEvent);
    };
    const done = () => setInstalled(true);
    if (window.matchMedia('(display-mode: standalone)').matches) done();
    window.addEventListener('beforeinstallprompt', show);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('beforeinstallprompt', show);
      window.removeEventListener('appinstalled', done);
    };
  }, []);
  if (installed) return null;
  return prompt ? (
    <Button
      variant="secondary"
      onClick={() => {
        void prompt.prompt();
        setPrompt(undefined);
      }}
    >
      Install CSI GCET
    </Button>
  ) : (
    <details>
      <summary className="cursor-pointer font-semibold">Install CSI GCET</summary>
      <p className="mt-2 text-sm">
        Use Install app in your browser menu or Share and Add to Home Screen on iPhone. Private
        records require an internet connection.
      </p>
    </details>
  );
}
