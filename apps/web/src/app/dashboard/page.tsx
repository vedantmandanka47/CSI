'use client';
import { useAuth } from '@/components/auth-context';
import Link from 'next/link';
import { SingleMemberDashboardResponseSchema, type MemberDashboardData } from '@csi/shared';
import { MemberPage, MemberStats } from '@/components/member/member-page';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import {Membership} from '@/components/membership';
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
  if (user?.applicant)
    return (
      <main className="mx-auto max-w-2xl space-y-6 px-5 py-16">
        <Badge>Application pending</Badge>
        <h1 className="font-display text-3xl font-bold">Welcome, {user.full_name}</h1>
        <Membership applicant name={user.full_name}/>
        <Card className="space-y-4">
          <h2 className="font-semibold">Email verified</h2>
          <p>
            Your digital ID will be available after payment confirmation and approval.
          </p>
          <ButtonLink href="/account" variant="secondary">
            Account security
          </ButtonLink>
        </Card>
      </main>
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
  const status = membershipState(profile.status, profile.valid_until);
  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-5">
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
          </p>
        </div>
        {status === 'active' ? (
          <ButtonLink href="/id-card">Show member ID</ButtonLink>
        ) : status === 'pending' ? (
          <ButtonLink href="/verify-email">Verify email</ButtonLink>
        ) : (
          <p className="text-sm">Contact the branch to review your membership.</p>
        )}
      </Card>
      <Membership name={profile.name}/>
      <Link href="/account" className="inline-block font-semibold underline">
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
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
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
              <ul className="divide-y divide-border">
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
              </ul>
            </Card>
          ) : (
            <EmptyState title="No past events yet" />
          )}
        </div>
        <section className="min-w-0 space-y-5">
          <SectionHeader title="Recent activity" />
          {activity.length ? (
            <Card>
              <ol className="space-y-6">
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
              </ol>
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
