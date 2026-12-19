import type { PublicEventSummary } from '@csi/shared';

export const upcomingEventPath = '/events?status=upcoming&per_page=1';

export function upcomingTitle(payload: { data: PublicEventSummary[] } | null) {
  const title = Array.isArray(payload?.data) ? payload.data[0]?.title : null;
  return typeof title === 'string' && title.trim() ? title.trim() : null;
}

export function registrationAvailable(event: PublicEventSummary, now = Date.now()) {
  return event.is_registration_open &&
    (event.state === 'published' || event.state === 'registration_open') &&
    Date.parse(event.ends_at) > now &&
    (!event.registration_opens_at || Date.parse(event.registration_opens_at) <= now) &&
    (!event.registration_closes_at || Date.parse(event.registration_closes_at) >= now);
}

export function loginDestination(search: string) {
  const redirect = new URLSearchParams(search).get('redirect');
  return redirect && /^\/events\/[a-z0-9-]{2,100}$/.test(redirect) ? redirect : '/dashboard';
}
