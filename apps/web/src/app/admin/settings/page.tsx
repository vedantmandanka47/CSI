'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import {
  defaultAttendance,
  defaultLifecycle,
  defaultCommunications,
  appointmentRoles,
  policyRoles,
  editablePermissions,
  accessBatchSchema,
  type AccessChange,
  type AccessPolicy,
} from '@csi/shared';
import { OperationsPage, useRecords } from '@/components/operations';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select, Textarea } from '@/components/ui/field';
import { Notice } from '@/components/ui/feedback';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/components/auth-context';
import { Transfer } from '../transfer';

type Snapshot = {
  version: number;
  policy: AccessPolicy;
  committees: { id: string; code: string; name: string; description: string }[];
  people: {
    id: string;
    name: string;
    email: string;
    permissions: string[];
    status: string;
    roleAssignments: {
      id: string;
      role: { code: string };
      committeeId: string | null;
      termStart: string;
      termEnd: string | null;
    }[];
  }[];
  history: {
    version: number;
    reason: string;
    actorId: string;
    createdAt: string;
    changes: unknown[];
  }[];
};
const titles: Record<string, string> = {
  core: 'Head',
  subcore: 'Executive',
  vp: 'Vice President',
  faculty: 'Faculty Advisor',
  admin: 'Retired Admin',
};
const title = (role: string) => titles[role] ?? role.charAt(0).toUpperCase() + role.slice(1);
const sections = [
  'Appointments',
  'Membership',
  'Communications',
  'Committee work',
  'Attendance',
  'Certificates',
  'Documents',
  'Achievements',
  'Finance',
  'Lifecycle',
  'Permissions',
  'Committees',
  'Bulk changes',
  'History',
  'Handover',
];
export default function Settings() {
  return (
    <OperationsPage memberFeedback adminOnly title="President settings">
      <Editor />
    </OperationsPage>
  );
}
function Editor() {
  const { data, feedback, reload } = useRecords<Snapshot>('/admin/settings');
  const { user } = useAuth();
  const [section, setSection] = useState(sections[0]);
  const [personId, pick] = useState('');
  const [role, setRole] = useState('core');
  const [teamId, setTeam] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [review, setReview] = useState<{
    digest: string;
    descriptions: string[];
    batch: unknown;
  }>();

  const index = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(section);
  const locked = useRef(false);
  useLayoutEffect(() => {
    const nav = index.current;
    const title = heading.current;
    const panel = title?.parentElement;
    const active = nav?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    const pill = nav?.querySelector<HTMLElement>('[data-marker]');
    if (!nav || !title || !panel || !active || !pill) return;
    const position = () => {
      pill.style.width = active.offsetWidth + 'px';
      pill.style.height = active.offsetHeight + 'px';
      pill.style.transform = 'translate(' + active.offsetLeft + 'px,' + active.offsetTop + 'px)';
    };
    const start = getComputedStyle(pill).transform;
    pill.getAnimations().forEach((a) => a.cancel());
    panel.getAnimations().forEach((a) => a.cancel());
    position();
    if (previous.current !== section) {
      if (
        nav.closest('[data-input="pointer"]') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        const timing = {
          duration: 180,
          easing: getComputedStyle(nav).getPropertyValue('--public-ease').trim(),
        };
        pill.animate([{ transform: start }, { transform: pill.style.transform }], timing);
        panel.animate([{ opacity: 0.45 }, { opacity: 1 }], timing);
      }
      if (
        title.getBoundingClientRect().top > innerHeight - 80 ||
        title.getBoundingClientRect().top < 0
      )
        title.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    previous.current = section;
    const resize = new ResizeObserver(position);
    resize.observe(nav);
    resize.observe(active);
    return () => resize.disconnect();
  }, [section, data]);

  useLayoutEffect(() => {
    const title = heading.current;
    if (
      title &&
      (review || error || message) &&
      (title.getBoundingClientRect().top < 0 ||
        title.getBoundingClientRect().top > innerHeight - 100)
    )
      title.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [review, error, message, data]);
  if (!data) return feedback;
  const { people, committees, policy, version, history } = data;
  const rule = policy.work?.find((w) => w.id === teamId) ?? {
    fileRequired: false,
    templates: true,
    guides: true,
    reminders: true,
    maxMB: 10,
  };
  const person = people.find((p) => p.id === personId);
  const team = committees.find((c) => c.id === teamId);
  const options = people.map((p) => (
    <option key={p.id} value={p.id}>
      {p.name} · {p.email}
    </option>
  ));
  const teams = committees.map((c) => (
    <option key={c.id} value={c.id}>
      {c.name}
    </option>
  ));
  const scoped = ['core', 'subcore'].includes(role);
  async function run(fn: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save. Please retry.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function preview(changes: unknown) {
    return run(async () => {
      const result = accessBatchSchema.safeParse({ version, changes, reason });
      if (!result.success)
        throw Error(result.error.issues.map((i) => i.path.join('.') + ' · ' + i.message).join(' '));
      const res = await apiClient.post<{ digest: string; descriptions: string[] }>(
        '/admin/settings/preview',
        result.data,
      );
      setReview({ ...res, batch: result.data });
    });
  }
  function save() {
    return run(async () => {
      const result = await apiClient.post<{ version: number }>('/admin/settings/apply', {
        batch: review?.batch,
        digest: review?.digest,
      });
      if (!(result?.version > version))
        throw Error('Revision not confirmed. Reload settings before retrying.');
      setReview(undefined);
      setReason('');
      setMessage('Changes saved.');
      reload();
    });
  }
  const submit = (
    <Button type="submit" isLoading={busy} loadingText="Previewing…">
      Preview changes
    </Button>
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-text-muted">Revision {version}</span>
        <ButtonLink href="/admin/people" variant="secondary">
          Manage accounts
        </ButtonLink>
      </div>
      <div className="settings-layout grid items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav
          ref={index}
          aria-label="Settings sections"
          className="settings-index relative grid gap-1 rounded-xl bg-surface-raised p-2"
        >
          <span
            aria-hidden="true"
            data-marker
            className="pointer-events-none absolute left-0 top-0 rounded-pill bg-primary"
          />
          {sections.map((s) => (
            <Button
              key={s}
              className="relative min-h-11 min-w-0 justify-start text-left [overflow-wrap:anywhere]"
              disabled={busy}
              aria-pressed={section === s}
              variant={section === s ? 'primary' : 'ghost'}
              onClick={() => {
                setSection(s);
                setReview(undefined);
                setMessage('');
                setError('');
              }}
            >
              {s}
            </Button>
          ))}
        </nav>
        <Card className="min-w-0 space-y-5 break-words">
          <h2 ref={heading} className="font-display text-xl font-bold">
            {section}
          </h2>
          {error && <Notice error>{error}</Notice>}
          {message && <Notice>{message}</Notice>}
          {review ? (
            <div className="space-y-4">
              <h3 className="font-semibold">Review revision {version + 1}</h3>
              <p className="break-words">{reason}</p>
              <ul className="list-disc space-y-2 break-words pl-5">
                {review.descriptions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <Button isLoading={busy} loadingText="Applying…" onClick={save}>
                  Apply changes
                </Button>
                <Button disabled={busy} variant="secondary" onClick={() => setReview(undefined)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <fieldset disabled={busy} className="min-w-0 space-y-5">
              {section !== 'Handover' && (
                <Input
                  label="Reason for change"
                  id="reason"
                  required
                  value={reason}
                  maxLength={300}
                  onChange={(e) => setReason(e.target.value)}
                  hint="Use at least three characters. This is recorded in the revision history."
                />
              )}
              {section === 'Lifecycle' && (
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void preview([
                      {
                        kind: 'lifecycle',
                        reminders: String(f.get('reminders')).split(',').map(Number),
                        attachmentMB: Number(f.get('limit')),
                        backupHour: Number(f.get('hour')),
                        auditMonth: f.has('month'),
                      },
                    ]);
                  }}
                >
                  <LifecycleHealth />
                  <p>
                    Recovery and backup retention each last seven days. Paid renewal reviews and
                    active Mentor appointments postpone recovery. Larger ZIPs require sign-in to
                    download.
                  </p>
                  <Input
                    id="reminders"
                    label="Reminder days before expiry"
                    name="reminders"
                    required
                    hint="Comma-separated days from 1 to 90. Default 10, 5, 1."
                    defaultValue={(policy.lifecycle ?? defaultLifecycle).reminders.join(', ')}
                  />
                  <Input
                    id="limit"
                    label="ZIP attachment limit (MB)"
                    name="limit"
                    required
                    type="number"
                    min={1}
                    max={20}
                    defaultValue={(policy.lifecycle ?? defaultLifecycle).attachmentMB}
                  />
                  <Input
                    id="hour"
                    label="Daily database backup hour (IST)"
                    name="hour"
                    required
                    type="number"
                    min={0}
                    max={23}
                    defaultValue={(policy.lifecycle ?? defaultLifecycle).backupHour}
                  />
                  <label className="block">
                    <input
                      type="checkbox"
                      name="month"
                      defaultChecked={(policy.lifecycle ?? defaultLifecycle).auditMonth}
                    />{' '}
                    Retain the audit identifier for one calendar month after deletion
                  </label>
                  <Button type="submit" isLoading={busy} loadingText="Previewing…">
                    Preview changes
                  </Button>
                </form>
              )}
              {section === 'Certificates' && (
                <form
                  key={version}
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void preview([
                      {
                        kind: 'certificates',
                        uploads: f.has('uploads'),
                        delivery: f.has('delivery'),
                        maxMB: Number(f.get('maxMB')),
                      },
                    ]);
                  }}
                >
                  <label className="block">
                    <input
                      type="checkbox"
                      name="uploads"
                      defaultChecked={policy.certificates?.uploads ?? true}
                    />{' '}
                    Accept designer uploads
                  </label>
                  <label className="block">
                    <input
                      type="checkbox"
                      name="delivery"
                      defaultChecked={policy.certificates?.delivery ?? true}
                    />{' '}
                    Email signed certificates
                  </label>
                  <Input
                    id="maxMB"
                    name="maxMB"
                    type="number"
                    min={1}
                    max={8}
                    required
                    label="PDF size limit in MB"
                    defaultValue={policy.certificates?.maxMB ?? 8}
                  />
                  <p>
                    Both options start enabled. Paused emails stay queued. Choose participating
                    events in{' '}
                    <ButtonLink variant="secondary" href="/admin/certificates">
                      Certificate tasks
                    </ButtonLink>
                    .
                  </p>
                  {submit}
                </form>
              )}
              {section === 'Documents' && (
                <form
                  key={version}
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void preview([
                      {
                        kind: 'documents',
                        photos: f.has('photos'),
                        artwork: f.has('artwork'),
                        days: Number(f.get('days')),
                      },
                    ]);
                  }}
                >
                  <label className="block">
                    <input
                      type="checkbox"
                      name="photos"
                      defaultChecked={policy.documents?.photos ?? true}
                    />{' '}
                    Share approved event photos with Design and Documentation
                  </label>
                  <label className="block">
                    <input
                      type="checkbox"
                      name="artwork"
                      defaultChecked={policy.documents?.artwork ?? true}
                    />{' '}
                    Allow public event artwork selected by leadership
                  </label>
                  <Input
                    id="days"
                    name="days"
                    type="number"
                    min={1}
                    max={7}
                    required
                    label="Days to keep new Motion uploads"
                    defaultValue={policy.documents?.days ?? 7}
                  />
                  <p>
                    Existing deadlines stay fixed. Both switches start enabled. Choose Mentor access
                    separately on each approved report in the Documentation workspace.
                  </p>
                  {submit}
                </form>
              )}
              {section === 'Achievements' && (
                <form
                  key={version}
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void preview([
                      {
                        kind: 'achievements',
                        dashboard: f.has('dashboard'),
                        corrections: f.has('corrections'),
                      },
                    ]);
                  }}
                >
                  <label className="block">
                    <input
                      type="checkbox"
                      name="dashboard"
                      defaultChecked={policy.achievements?.dashboard ?? true}
                    />{' '}
                    Show personal attendance and skills on the dashboard
                  </label>
                  <label className="block">
                    <input
                      type="checkbox"
                      name="corrections"
                      defaultChecked={policy.achievements?.corrections ?? true}
                    />{' '}
                    Allow attendance reviewers to correct verified and rejected check-ins
                  </label>
                  <p>
                    Both options start enabled. Hiding dashboard reports preserves verified history
                    and expiry ZIPs. Corrections affect future reports and eligibility checks.
                  </p>
                  {submit}
                </form>
              )}
              {section === 'Attendance' && (
                <form
                  key={version}
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void preview([
                      {
                        kind: 'attendance',
                        guestPasses: f.has('guestPasses'),
                        offlineSync: f.has('offlineSync'),
                        imports: f.has('imports'),
                        exports: f.has('exports'),
                      },
                    ]);
                  }}
                >
                  <p>
                    All four options start enabled. Changes apply across events and preserve
                    recorded attendance. Disabling guest passes also blocks existing guest codes.
                    Sync queued scans before turning off offline sync.
                  </p>
                  {(
                    [
                      ['guestPasses', 'Issue and accept guest passes'],
                      ['offlineSync', 'Accept offline check-ins'],
                      ['imports', 'Import registration lists'],
                      ['exports', 'Download attendee spreadsheets'],
                    ] as const
                  ).map(([key, label]) => (
                    <label className="block" key={key}>
                      <input
                        type="checkbox"
                        name={key}
                        defaultChecked={(policy.attendance ?? defaultAttendance)[key]}
                      />{' '}
                      {label}
                    </label>
                  ))}
                  <p>
                    Choose the check-in method in{' '}
                    <ButtonLink variant="secondary" href="/admin/event-planning">
                      Event planning
                    </ButtonLink>{' '}
                    and allowed fields in{' '}
                    <ButtonLink variant="secondary" href="/admin/attendance">
                      Attendance
                    </ButtonLink>
                    .
                  </p>
                  <Button type="submit" isLoading={busy} loadingText="Previewing…">
                    Preview changes
                  </Button>
                </form>
              )}
              {section === 'Finance' && (
                <form
                  key={version}
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void preview([
                      { kind: 'finance', carryForward: new FormData(e.currentTarget).has('carry') },
                    ]);
                  }}
                >
                  <label>
                    <input
                      type="checkbox"
                      name="carry"
                      defaultChecked={policy.carryForward ?? true}
                    />{' '}
                    Carry available funds into the next financial period
                  </label>
                  <p>
                    Applies at the next close. Reserved payments remain separate and all prior
                    statements stay available.
                  </p>
                  <Button type="submit" isLoading={busy} loadingText="Previewing…">
                    Preview changes
                  </Button>
                </form>
              )}
              {section === 'Committee work' && (
                <>
                  <Select
                    label="Workspace"
                    id="work-team"
                    value={teamId}
                    onChange={(e) => setTeam(e.target.value)}
                  >
                    <option value="">Choose a committee</option>
                    {teams}
                  </Select>
                  {team && (
                    <form
                      key={teamId + version}
                      className="space-y-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void preview([
                          {
                            kind: 'work',
                            id: teamId,
                            fileRequired: f.has('fileRequired'),
                            guides: f.has('guides'),
                            templates: f.has('templates'),
                            reminders: f.has('reminders'),
                            maxMB: Number(f.get('maxMB')),
                          },
                        ]);
                      }}
                    >
                      {(['fileRequired', 'guides', 'templates', 'reminders'] as const).map(
                        (k, i) => (
                          <label key={k} className="block">
                            <input type="checkbox" name={k} defaultChecked={rule[k]} />{' '}
                            {
                              [
                                'Require an attachment for official submissions',
                                'Enable guides',
                                'Enable templates',
                                'Send overdue task reminders',
                              ][i]
                            }
                          </label>
                        ),
                      )}
                      <Input
                        label="Library and comment attachment limit (MB)"
                        type="number"
                        id="work-size"
                        name="maxMB"
                        min={1}
                        max={10}
                        required
                        defaultValue={rule.maxMB}
                      />
                      <Button type="submit" isLoading={busy} loadingText="Previewing…">
                        Preview changes
                      </Button>
                    </form>
                  )}
                </>
              )}
              {section === 'Communications' && (
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void preview([
                      {
                        kind: 'communications',
                        email: f.has('email'),
                        feed: f.has('feed'),
                        vpPublish: f.has('vpPublish'),
                        renewals: f.has('renewals'),
                      },
                    ]);
                  }}
                >
                  <p>
                    All options start enabled. Personal notification choices take priority over
                    defaults. Account and membership notices always stay on. Pausing new renewals
                    lets existing requests finish.
                  </p>
                  {(['email', 'feed', 'vpPublish', 'renewals'] as const).map((key) => (
                    <label key={key} className="block">
                      <input
                        type="checkbox"
                        name={key}
                        defaultChecked={(policy.communications ?? defaultCommunications)[key]}
                      />{' '}
                      {
                        {
                          email: 'Announcement emails by default',
                          feed: 'Show announcements on Home by default',
                          vpPublish: 'Allow VP to publish and withdraw announcements',
                          renewals: 'Allow members to request renewals',
                        }[key]
                      }
                    </label>
                  ))}
                  <Button type="submit" isLoading={busy} loadingText="Previewing…">
                    Preview changes
                  </Button>
                </form>
              )}
              {section === 'Membership' && (
                <>
                  <p>
                    Both GPay and cash are enabled by default. Officers can register applicants by
                    default. Changes apply to new applications and invitations. Existing payments
                    and refunds keep their original terms.
                  </p>
                  <form
                    className="space-y-4"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const f = new FormData(event.currentTarget);
                      void preview([
                        {
                          kind: 'membership',
                          methods: f.get('methods'),
                          invites: f.has('invites'),
                        },
                      ]);
                    }}
                  >
                    <Select
                      label="Payment options"
                      name="methods"
                      id="methods"
                      defaultValue={policy.membership?.methods ?? 'both'}
                    >
                      <option value="both">GPay and cash</option>
                      <option value="cash">Cash only</option>
                      <option value="gpay">GPay only</option>
                    </Select>
                    <label className="block">
                      <input
                        name="invites"
                        type="checkbox"
                        defaultChecked={policy.membership?.invites ?? true}
                      />{' '}
                      Allow President and VP to register applicants
                    </label>
                    <Button type="submit" isLoading={busy} loadingText="Previewing…">
                      Preview changes
                    </Button>
                  </form>
                  <ButtonLink href="/admin/payments" variant="secondary">
                    Fees, QR and payment history
                  </ButtonLink>
                </>
              )}
              {section === 'Appointments' && (
                <>
                  <Select
                    id="person"
                    label="Account"
                    value={personId}
                    onChange={(e) => pick(e.target.value)}
                  >
                    <option value="">Select an account</option>
                    {options}
                  </Select>
                  {person && (
                    <>
                      <p className="break-words text-sm">
                        {person.status} · {person.permissions.join(', ') || 'No permissions'}
                      </p>
                      {person.roleAssignments.map((a) => (
                        <div
                          key={a.id}
                          className="flex flex-wrap items-center justify-between gap-2 border-b border-control pb-3"
                        >
                          <span>
                            {title(a.role.code)}{' '}
                            {committees.find((c) => c.id === a.committeeId)?.name}
                            <br />
                            <small>
                              {new Date(a.termStart).toLocaleDateString()} –{' '}
                              {a.termEnd ? new Date(a.termEnd).toLocaleDateString() : 'Open'}
                            </small>
                          </span>
                          {!['president', 'member'].includes(a.role.code) && (
                            <Button
                              variant="secondary"
                              onClick={() => preview([{ kind: 'end', id: a.id }])}
                            >
                              End appointment
                            </Button>
                          )}
                        </div>
                      ))}
                      {person.status === 'active' && (
                        <form
                          className="space-y-4"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const f = new FormData(e.currentTarget);
                            void preview([
                              {
                                kind: 'appoint',
                                userId: person.id,
                                role,
                                ...(scoped ? { committeeId: f.get('team') } : {}),
                                start: new Date(String(f.get('start'))).toISOString(),
                                end: new Date(String(f.get('end'))).toISOString(),
                              },
                            ]);
                          }}
                        >
                          <Select
                            label="New appointment"
                            id="role"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                          >
                            {appointmentRoles.map((r) => (
                              <option key={r} value={r}>
                                {title(r)}
                              </option>
                            ))}
                          </Select>
                          {scoped && (
                            <Select label="Committee" id="team" name="team" required>
                              <option value="">Choose a committee</option>
                              {teams}
                            </Select>
                          )}
                          <div className="grid gap-3 sm:grid-cols-2">
                            {['start', 'end'].map((d) => (
                              <Input
                                key={d}
                                id={d}
                                name={d}
                                label={title(d) + ' (local time)'}
                                type="datetime-local"
                                required
                              />
                            ))}
                          </div>
                          {submit}
                        </form>
                      )}
                    </>
                  )}
                </>
              )}
              {section === 'Permissions' && (
                <>
                  <p className="text-sm">
                    Individual rules take priority. A denial wins across roles. Only the President
                    can manage settings.
                  </p>
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void preview([
                        { kind: 'rule', ...Object.fromEntries(new FormData(e.currentTarget)) },
                      ]);
                    }}
                  >
                    <Select id="subject" name="subject" label="Role or account">
                      <optgroup label="Roles">
                        {policyRoles.map((r) => (
                          <option key={r} value={r}>
                            {title(r)}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Accounts">{options}</optgroup>
                    </Select>
                    <Select id="permission" name="permission" label="Page or action">
                      {editablePermissions.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </Select>
                    <Select id="value" name="value" label="Decision">
                      <option value="inherit">Use default</option>
                      <option value="allow">Allow</option>
                      <option value="deny">Deny</option>
                    </Select>
                    {submit}
                  </form>
                  <h3 className="font-semibold">Overrides</h3>
                  {policy.rules.length === 0 && <p>No overrides.</p>}
                  {policy.rules.map((r) => (
                    <p key={r.subject + r.permission}>
                      {people.find((p) => p.id === r.subject)?.name ?? title(r.subject)} ·{' '}
                      {r.permission} · {r.allow ? 'Allowed' : 'Denied'}
                    </p>
                  ))}
                </>
              )}
              {section === 'Committees' && (
                <>
                  <Select
                    id="committee"
                    label="Workspace"
                    value={teamId}
                    onChange={(e) => setTeam(e.target.value)}
                  >
                    <option value="">Create committee</option>
                    {teams}
                  </Select>
                  <form
                    key={teamId}
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void preview([
                        { kind: 'committee', ...Object.fromEntries(new FormData(e.currentTarget)) },
                      ]);
                    }}
                  >
                    <Input
                      label="Code"
                      id="code"
                      name="code"
                      readOnly={!!team}
                      defaultValue={team?.code}
                      required
                      hint="Use a unique lowercase code. Existing codes stay fixed."
                    />
                    <Input label="Name" id="name" name="name" defaultValue={team?.name} required />
                    <Textarea
                      label="Description"
                      id="description"
                      name="description"
                      defaultValue={team?.description}
                    />
                    {submit}
                  </form>
                  {team &&
                    (['uploadsOff', 'hiddenCommittees'] as const).map((setting) => (
                      <div className="flex items-center justify-between gap-2" key={setting}>
                        <span>
                          {setting === 'uploadsOff' ? 'File submissions' : 'Workspace access'}
                        </span>
                        <Button
                          variant="secondary"
                          onClick={() =>
                            preview([
                              {
                                kind: 'toggle',
                                id: team.id,
                                setting,
                                disabled: !policy[setting].includes(team.id),
                              },
                            ])
                          }
                        >
                          {policy[setting].includes(team.id) ? 'Enable' : 'Disable'}
                        </Button>
                      </div>
                    ))}
                </>
              )}
              {section === 'Bulk changes' && (
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      void preview(JSON.parse(String(new FormData(e.currentTarget).get('batch'))));
                    } catch {
                      setError('Enter a valid JSON array.');
                    }
                  }}
                >
                  <p>Paste up to 100 actions. Every row must pass validation before saving.</p>
                  <Textarea
                    id="batch"
                    name="batch"
                    label="JSON actions"
                    rows={8}
                    required
                    defaultValue={JSON.stringify(
                      [
                        {
                          kind: 'rule',
                          subject: 'subcore',
                          permission: 'assets.upload',
                          value: 'allow',
                        } satisfies AccessChange,
                      ],
                      null,
                      2,
                    )}
                  />
                  {submit}
                  <Button
                    variant="secondary"
                    onClick={() => {
                      const url = URL.createObjectURL(
                        new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
                      );
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'csi-access-' + version + '.json';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    Download current access records
                  </Button>
                </form>
              )}
              {section === 'History' && (
                <>
                  <p>
                    Restore permissions and workspace switches as a new revision. Changes to people
                    and appointments are separate.
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => preview([{ kind: 'restore', version: 0 }])}
                  >
                    Preview default settings
                  </Button>
                  {history.map((h) => (
                    <details key={h.version} className="space-y-3 border-t border-control pt-3">
                      <summary className="cursor-pointer break-words">
                        #{h.version} · {h.reason}
                      </summary>
                      <p>
                        {people.find((p) => p.id === h.actorId)?.name ?? 'Former officer'} ·{' '}
                        {new Date(h.createdAt).toLocaleString()}
                      </p>
                      <pre className="overflow-auto text-xs">
                        {JSON.stringify(h.changes, null, 2)}
                      </pre>
                      <Button
                        variant="secondary"
                        onClick={() => preview([{ kind: 'restore', version: h.version }])}
                      >
                        Preview restore
                      </Button>
                    </details>
                  ))}
                </>
              )}
              {section === 'Handover' && (
                <Transfer
                  people={people.filter(
                    (p) =>
                      p.id !== user?.id &&
                      p.status === 'active' &&
                      p.roleAssignments.some((a) => a.role.code === 'member'),
                  )}
                />
              )}
            </fieldset>
          )}
        </Card>
      </div>
    </>
  );
}

function LifecycleHealth() {
  const { data, feedback } = useRecords<{
    lastRun: string | null;
    lastBackup: string | null;
    failures: number;
  }>('/membership/health');
  if (!data) return feedback;
  const stale =
    !data.lastRun ||
    Date.now() - Date.parse(data.lastRun) > 1800000 ||
    !data.lastBackup ||
    Date.now() - Date.parse(data.lastBackup) > 26 * 3600000;
  return (
    <Notice error={stale || data.failures > 0}>
      {stale ? 'Worker or backup overdue. ' : ''}Last check{' '}
      {data.lastRun ? new Date(data.lastRun).toLocaleString() : 'never'} · Last backup{' '}
      {data.lastBackup ? new Date(data.lastBackup).toLocaleString() : 'never'} · Failed operations{' '}
      {data.failures}
    </Notice>
  );
}
