import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EventCard } from '@/components/ui/event-card';
import { formatEventDateTime } from '@/lib/utils';
import { describe, expect, it } from 'vitest';
import {
  loginDestination,
  upcomingTitle,
  registrationAvailable,
  upcomingEventPath,
} from '../../../apps/web/src/lib/event-navigation';
import { parsePublicStatus, parseUpcomingEvents } from '../../../apps/web/src/lib/public-data';

const now = Date.parse('2026-02-01T00:00:00Z');
const before = '2026-01-01T00:00:00Z';
const after = '2026-03-01T00:00:00Z';
const drive = { is_open: true, opens_at: before, closes_at: after, message: 'Open' };
const aggregates = { active_members: 0, total_events: 0, certificates_issued: 0 };
const event = {
  id: 'fbb4b69b-cd3e-4624-be3a-2d33a8f864c0',
  slug: 'lab-1',
  title: 'Lab',
  category: 'workshop',
  description: '',
  starts_at: before,
  ends_at: after,
  capacity: 1,
  registered_count: 1,
  remaining_capacity: 0,
  is_registration_open: true,
  is_full: true,
  state: 'published' as const,
};
const meta = { page: 1, per_page: 1, total: 1, total_pages: 1 };

describe('public status', () => {
  it('preserves all three zero counts and the open window', () => {
    const status = parsePublicStatus({ aggregates, membership_drive: drive }, now);
    expect(status?.metrics.map(({ value }) => value)).toEqual([0, 0, 0]);
    expect(status?.open).toBe(true);
  });

  it.each([{ is_open: false }, { closes_at: before }, { opens_at: after }, { opens_at: null }])(
    'does not advertise enrollment for %o', (override) => {
      const status = parsePublicStatus({ aggregates, membership_drive: { ...drive, ...override } }, now);
      expect(status?.open).toBe(false);
    },
  );

  it('refreshes scheduled and open drives at the next status change', () => {
    const payload = { aggregates, membership_drive: drive };
    const start = Date.parse(before);
    const end = Date.parse(after);
    expect(parsePublicStatus({ ...payload, membership_drive: { ...drive, is_open: false } }, start - 1)?.refreshAt).toBe(start);
    expect(parsePublicStatus(payload, start)?.refreshAt).toBe(end + 1);
    expect(parsePublicStatus(payload, end)?.open).toBe(true);
    expect(parsePublicStatus(payload, end + 1)?.refreshAt).toBeNull();
  });

  it('distinguishes unavailable data from an empty schedule', () => {
    expect(parsePublicStatus(null)).toBeNull();
    expect(parsePublicStatus({ aggregates })).toBeNull();
    expect(parseUpcomingEvents(null)).toBeNull();
    expect(parseUpcomingEvents({ data: [{}], meta })).toBeNull();
    expect(parseUpcomingEvents({ data: [], meta: { ...meta, total: 0, total_pages: 0 } })).toEqual([]);
  });
});

describe('event previews', () => {
  it('reads the paginated list contract', () => {
    expect(upcomingEventPath).toBe('/events?status=upcoming&per_page=1');
    expect(parseUpcomingEvents({ data: [event], meta })?.[0]?.slug).toBe('lab-1');
  });

  it('renders only a non-empty title in the sign-in panel', () => {
    expect(upcomingTitle({ data: [event] })).toBe('Lab');
    expect(upcomingTitle({ data: [] })).toBeNull();
    expect(upcomingTitle({ data: [{ ...event, title: '  ' }] })).toBeNull();
    expect(upcomingTitle(null)).toBeNull();
  });

  it('only offers a waitlist while registration is available', () => {
    expect(registrationAvailable(event, now)).toBe(true);
    expect(registrationAvailable({ ...event, is_registration_open: false }, now)).toBe(false);
    expect(registrationAvailable({ ...event, registration_closes_at: before }, now)).toBe(false);
    expect(registrationAvailable({ ...event, registration_opens_at: after }, now)).toBe(false);
    expect(registrationAvailable({ ...event, ends_at: before }, now)).toBe(false);
    expect(registrationAvailable({ ...event, state: 'completed' }, now)).toBe(false);
  });
});

describe('post-login navigation', () => {
  it('accepts an encoded local event detail path', () => {
    expect(loginDestination('?redirect=%2Fevents%2Flab-1')).toBe('/events/lab-1');
  });
  it.each(['', '//example.org', 'https://example.org', '/admin', '/events/..', '/events/a%2Fb'])(
    'falls back to home for %s', (path) => {
      expect(loginDestination('?redirect=' + path)).toBe('/dashboard');
    },
  );
});

describe('Calendar presentation', () => {
  it('shows both local dates for an event crossing midnight in India', () => {
    const when = formatEventDateTime('2030-02-01T18:00:00Z', '2030-02-01T19:00:00Z');
    expect(when).toMatch(/0?1 Feb,? 2030.*0?2 Feb,? 2030.*IST/);
  });

  it('preserves links and avoids offering a closed waitlist', () => {
    const card = renderToStaticMarkup(createElement(EventCard, { event: { ...event, is_registration_open: false } }));
    expect(card).toContain('Registration closed');
    expect(card).not.toContain('Join waitlist');
    expect(card).toContain('/events/lab-1');
    expect(card).toContain('/api/events/' + event.id + '/ics');
  });
});
