'use client';
import { MotionList } from '@/components/ui/motion-presence';
import { PersonalHome, Install } from '@/components/personal-home';
import { PermissionCode } from '@csi/shared';
import { useAuth } from '@/components/auth-context';
import Link from 'next/link';
import { SingleMemberDashboardResponseSchema, type MemberDashboardData } from '@csi/shared';
import { MemberPage, MemberStats } from '@/components/member/member-page';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Membership } from '@/components/membership';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { SectionHeader } from '@/components/ui/section-header';
import { apiClient } from '@/lib/api-client';
import { memberDate, membershipState } from '@/lib/member-records';
import { formatEventDateTime } from '@/lib/utils';

async function loadDashboard(signal: AbortSignal) {
  return SingleMemberDashboardResponseSchema.parse(
    await apiClient.get('/me/dashboard', { signal, cache: 'no-store' }),
  ).data;
}
export default function Dashboard() {
  const { user } = useAuth();
  if (user?.applicant || (user && !user.permissions.includes(PermissionCode.SELF_DASHBOARD)))
    return (
      <section key={user.id} className="member-canvas mx-auto max-w-3xl space-y-5 px-5 py-8">
        <Badge>{user.applicant ? 'Applicant' : 'My account'}</Badge>
        <h1 className="font-display text-3xl font-bold">Welcome, {user.full_name}</h1>
        <Membership applicant={user.applicant} name={user.full_name} />
        <Card className="space-y-4">
          <h2 className="font-semibold">Email verified</h2>
          <p>
            {user.applicant
              ? 'Your digital ID will be available after payment confirmation and approval.'
              : 'Your account and membership records remain available here.'}
          </p>
          <ButtonLink href="/account" variant="secondary">
            Account security
          </ButtonLink>
        </Card>
        <Install />
      </section>
    );
  return (
    <MemberPage dashboard title="Dashboard" load={loadDashboard}>
      {(data) => <Overview data={data} />}
    </MemberPage>
  );
}

function Overview({ data }: { data: MemberDashboardData }) {
  const {
    profile,
    statistics: stats,
    upcoming_events: upcoming,
    past_registrations: past,
    recent_activity: activity,
  } = data;
  const { user } = useAuth();
  const days = Math.ceil((Date.parse(profile.valid_until) - Date.now()) / 86400000);
  const status = membershipState(profile.status, profile.valid_until);
  return (
    <>
      <Card className="member-profile flex flex-wrap items-center justify-between gap-5">
        <div className="min-w-0 space-y-2 break-words">
          <Badge variant={status === 'active' ? 'success' : 'default'}>Membership · {status}</Badge>
          <h2 className="font-display text-2xl font-bold">{profile.name}</h2>
          <p className="text-sm text-text-muted">
            {[profile.enrollment_no, profile.branch, profile.year ? 'Year ' + profile.year : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <p className="text-sm">
            {status === 'expired' ? 'Expired' : 'Valid until'} {memberDate(profile.valid_until)}
            {days > 0 && status === 'active'
              ? ' · ' + days + (days === 1 ? ' day left' : ' days left')
              : ''}
          </p>
        </div>
        {status === 'active' && user?.permissions.includes(PermissionCode.SELF_IDCARD) ? (
          <ButtonLink href="/id-card">Show member ID</ButtonLink>
        ) : status === 'pending' ? (
          <ButtonLink href="/verify-email">Verify email</ButtonLink>
        ) : (
          <p className="text-sm">Contact the branch to review your membership.</p>
        )}
      </Card>
      <PersonalHome />
      <Membership name={profile.name} />
      <Install />
      <Link href="/account" className="inline-flex min-h-12 items-center rounded-pill bg-secondary-container px-5 font-semibold text-on-secondary-container hover:underline">
        Account security
      </Link>
      <MemberStats
        values={{
          Registrations: stats.total_registered_events,
          Attended: stats.attended_events_count,
          Attendance: stats.attendance_percentage + '%',
          Certificates: stats.certificates_count,
        }}
      />
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0 space-y-5">
          <SectionHeader title="Upcoming events" actionHref="/events" actionLabel="Browse events" />
          {!upcoming.length && (
            <EmptyState title="No upcoming registrations">
              Your registered events will appear here.
            </EmptyState>
          )}
          {upcoming.map((event) => (
            <Card key={event.registration_id} className="space-y-3 break-words">
              <Badge variant="primary">{event.status}</Badge>
              <h3 className="font-display text-xl font-semibold">{event.title}</h3>
              <p className="text-sm text-text-muted">
                {formatEventDateTime(event.starts_at, event.ends_at)}
                {event.venue_name && ' · ' + event.venue_name}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <ButtonLink href={'/events/' + event.slug} variant="secondary">
                  Event details
                </ButtonLink>
                <a
                  href={'/api/events/' + event.event_id + '/ics'}
                  download
                  className="text-sm font-semibold text-primary underline"
                >
                  Add to calendar
                </a>
              </div>
            </Card>
          ))}
          <SectionHeader title="Past registrations" />
          {past.length ? (
            <Card>
              <MotionList as="ul" className="divide-y divide-border">
                {past.map((item) => (
                  <li
                    key={item.registration_id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0 break-words">
                      <Link className="font-semibold hover:underline" href={'/events/' + item.slug}>
                        {item.title}
                      </Link>
                      <p className="text-sm text-text-muted">{memberDate(item.starts_at)}</p>
                    </div>
                    <Badge>{item.attendance_status}</Badge>
                  </li>
                ))}
              </MotionList>
            </Card>
          ) : (
            <EmptyState title="No past events yet" />
          )}
        </div>
        <section className="min-w-0 space-y-5">
          <SectionHeader title="Recent activity" />
          {activity.length ? (
            <Card>
              <MotionList as="ol" className="space-y-6">
                {activity.map((item) => (
                  <li
                    key={item.id}
                    className="space-y-1 border-l-2 border-primary pl-4 break-words"
                  >
                    <time className="text-sm text-text-muted" dateTime={item.timestamp}>
                      {memberDate(item.timestamp)}
                    </time>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-sm text-text-muted">{item.description}</p>
                  </li>
                ))}
              </MotionList>
            </Card>
          ) : (
            <EmptyState title="No recent activity" />
          )}
          <ButtonLink className="w-full" variant="secondary" href="/passport">
            View activity and certificates
          </ButtonLink>
        </section>
      </div>
    </>
  );
}
