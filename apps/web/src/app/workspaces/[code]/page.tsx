'use client';
import { use, useState, useLayoutEffect, useRef } from 'react';

import { useRouter } from 'next/navigation';
import {
  type CommitteeWorkspaceDetails,
  type WorkspacesListResponse,
  type TaskListResponse,
} from '@csi/shared';
import { useAuth } from '@/components/auth-context';
import { OperationsPage, useRecords } from '@/components/operations';
import { Button, ButtonLink } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState, Notice } from '@/components/ui/feedback';
import { SectionHeader } from '@/components/ui/section-header';
import { MemberStats } from '@/components/member/member-page';
import { memberDate } from '@/lib/member-records';
import { workspaceRights } from '@/lib/workspace';
import { Library, type LibraryData } from '@/components/workspace/library';
import { Tasks } from '@/components/workspace/tasks';
import { Checklists } from '@/components/workspace/checklists';
import { Assets } from '@/components/workspace/assets';

export default function WorkspacePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  return (
    <OperationsPage memberFeedback workspace title="Committee workspace">
      <Workspace key={code} path={'/workspaces/' + encodeURIComponent(code)} />
    </OperationsPage>
  );
}
const tabs = [
  'Overview',
  'Tasks',
  'Events',
  'Submissions',
  'Guides',
  'Templates',
  'Checklists',
  'Assets',
  'Roster',
  'Operations',
] as const;
function Workspace({ path }: { path: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const { data, error, feedback } = useRecords<CommitteeWorkspaceDetails>(path);
  const library = useRecords<LibraryData>(path + '/library');
  const directory = useRecords<WorkspacesListResponse>('/me/workspaces');
  const [tab, setTab] = useState<(typeof tabs)[number]>('Overview');
  const [search, setSearch] = useState('');
  const bar = useRef<HTMLElement>(null);
  const previous = useRef(tab);
  useLayoutEffect(() => {
    const nav = bar.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    const pill = nav.querySelector<HTMLElement>('[data-indicator]');
    if (!active || !pill) return;
    const position = () => {
      pill.style.transform =
        'translate(' +
        active.offsetLeft +
        'px,' +
        active.offsetTop +
        'px) scaleX(' +
        active.offsetWidth / 100 +
        ')';
      pill.style.height = active.offsetHeight + 'px';
    };
    const start = getComputedStyle(pill).transform;
    pill.getAnimations().forEach((a) => a.cancel());
    position();
    if (
      previous.current !== tab &&
      nav.closest('[data-input="pointer"]') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      pill.animate([{ transform: start }, { transform: pill.style.transform }], {
        duration: 180,
        easing: getComputedStyle(nav).getPropertyValue('--public-ease').trim(),
      });
    }
    previous.current = tab;
    const observer = new ResizeObserver(position);
    observer.observe(nav);
    observer.observe(active);
    return () => observer.disconnect();
  }, [tab, data, library.data]);
  if (error?.status === 404) return <Notice error>Workspace not found.</Notice>;
  if (error?.status === 403) return <Notice error>{error.message}</Notice>;
  if (!data || !user) return feedback;
  const {
    committee,
    currentUserAccess: access,
    metrics,
    activeSessions,
    recentEvents,
    members,
  } = data;
  const rights = { ...workspaceRights(access, user.id), ...library.data?.rights };
  const caps = access.capabilities;
  const roster = members.filter((m) =>
    [m.name, m.email, m.roleName, m.branch]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <Card className="workspace-identity flex flex-wrap items-center gap-4 break-words">
        <SectionHeader title={committee.name} description={committee.description} />
        <Badge variant="primary">{access.roleName}</Badge>
        {access.termEnd && <p>Term ends {memberDate(access.termEnd)}</p>}
        {directory.data && directory.data.workspaces.length > 1 && (
          <Select
            id="switch"
            label="Switch committee"
            value={committee.code}
            onChange={(e) => router.push('/workspaces/' + encodeURIComponent(e.target.value))}
          >
            {directory.data.workspaces.map((w) => (
              <option key={w.id} value={w.code}>
                {w.name}
              </option>
            ))}
          </Select>
        )}
      </Card>
      <nav
        ref={bar}
        aria-label="Workspace sections"
        className="section-switcher relative flex flex-wrap gap-2"
      >
        <span
          aria-hidden="true"
          data-indicator=""
          className="absolute left-0 top-0 pointer-events-none w-[100px] origin-left rounded-pill bg-primary"
        />
        {tabs
          .filter((t) =>
            t === 'Guides'
              ? rights.rule?.guides !== false
              : t === 'Templates'
                ? rights.rule?.templates !== false
                : true,
          )
          .map((name) => (
            <Button
              key={name}
              aria-pressed={tab === name}
              className="relative"
              variant={tab === name ? 'primary' : 'ghost'}
              onClick={() => setTab(name)}
            >
              {name}
            </Button>
          ))}
      </nav>
      {tab === 'Overview' && (
        <>
          <MemberStats
            values={{
              Members: metrics.totalMembers,
              Core: metrics.coreHeads,
              Subcore: metrics.subcoreExecutives,
              Volunteers: metrics.committeeVolunteers,
            }}
          />
          <PriorityTasks path={path} show={() => setTab('Tasks')} />
          <div className="grid gap-3 md:grid-cols-2">
            <Card className="space-y-3">
              <SectionHeader title="Open sessions" />
              {activeSessions.length ? (
                activeSessions.map((s) => (
                  <p key={s.id}>
                    {s.eventTitle} · {s.sessionType}
                  </p>
                ))
              ) : (
                <p>No open sessions.</p>
              )}
            </Card>
            <Card className="space-y-3">
              <SectionHeader title="Branch events" actionHref="/events" actionLabel="All events" />
              {recentEvents.length ? (
                recentEvents.slice(0, 8).map((e) => (
                  <p key={e.id}>
                    {e.state === 'draft' ? (
                      <strong>{e.title} · Private</strong>
                    ) : (
                      <ButtonLink variant="secondary" size="sm" href={'/events/' + e.slug}>
                        {e.title}
                      </ButtonLink>
                    )}{' '}
                    · {memberDate(e.startsAt)}
                  </p>
                ))
              ) : (
                <p>No recent events.</p>
              )}
            </Card>
          </div>
        </>
      )}
      {tab === 'Events' && (
        <Card>
          <SectionHeader title="Recent events" actionHref="/events" actionLabel="All events" />
          {recentEvents.length ? (
            recentEvents.map((e) => (
              <p key={e.id} className="py-3">
                {e.state === 'draft' ? (
                  <strong>{e.title} · Private</strong>
                ) : (
                  <ButtonLink variant="secondary" size="sm" href={'/events/' + e.slug}>
                    {e.title}
                  </ButtonLink>
                )}{' '}
                · {memberDate(e.startsAt)}
              </p>
            ))
          ) : (
            <p>No recent events.</p>
          )}
        </Card>
      )}
      {library.feedback}
      {library.data && (tab === 'Guides' || tab === 'Templates' || tab === 'Submissions') && (
        <Library
          key={tab}
          kind={tab === 'Guides' ? 'guide' : tab === 'Templates' ? 'template' : 'submission'}
          path={path}
          data={library.data}
          actor={user.id}
          refresh={library.refresh}
        />
      )}
      {tab === 'Tasks' && (
        <Tasks
          path={path}
          rights={rights}
          members={members}
          library={library.data}
          refresh={library.refresh}
          events={recentEvents}
        />
      )}
      {tab === 'Checklists' && <Checklists path={path} rights={rights} />}
      {tab === 'Assets' && <Assets path={path} rights={rights} />}
      {tab === 'Roster' && (
        <>
          <Input
            type="search"
            id="member-search"
            label="Search the roster"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {!roster.length && <EmptyState title="No matching members" />}
          <div className="workspace-directory grid gap-3">
            {roster.map((m) => (
              <Card key={m.userId + m.roleCode} className="min-w-0 space-y-2 break-words">
                <h2 className="font-display text-lg font-bold">{m.name}</h2>
                <Badge>{m.roleName}</Badge> {!m.isActive && <Badge>Inactive</Badge>}
                <p className="text-sm">{m.email}</p>
                <p className="text-sm text-text-muted">
                  {[m.branch, m.year && 'Year ' + m.year].filter(Boolean).join(' · ')}
                </p>
              </Card>
            ))}
          </div>
        </>
      )}
      {tab === 'Operations' && (
        <Card className="space-y-4">
          <SectionHeader title="Your permissions" />
          <dl className="divide-y divide-border">
            {Object.entries(caps).map(([key, allowed]) => (
              <div key={key} className="flex flex-wrap justify-between gap-2 py-3">
                <dt>{key.replace(/^can/, '').replace(/([a-z])([A-Z])/g, '$1 $2')}</dt>
                <dd>{allowed ? 'Allowed' : 'Restricted'}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-3">
            {caps.canTakeAttendance && <ButtonLink href="/admin/attendance">Attendance</ButtonLink>}
            {caps.canBookVenues && <ButtonLink href="/admin/venues">Venues</ButtonLink>}
            {caps.canManageRoster && <ButtonLink href="/admin/members">Membership</ButtonLink>}
          </div>
        </Card>
      )}
    </>
  );
}

function PriorityTasks({ path, show }: { path: string; show: () => void }) {
  const { data, feedback } = useRecords<TaskListResponse>(path + '/tasks');
  return (
    <Card className="space-y-3">
      <SectionHeader title="Recent tasks" />
      {feedback}
      {data && !data.tasks.length && <p>No tasks yet.</p>}
      {data?.tasks.slice(0, 3).map((t) => (
        <p className="break-words" key={t.id}>
          {t.title} · {t.priority} · {t.status.replaceAll('_', ' ')}
        </p>
      ))}
      <Button variant="secondary" onClick={show}>
        View all tasks
      </Button>
    </Card>
  );
}
