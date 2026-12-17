import { PaginatedEventsResponseSchema, publicStatusResponseSchema } from '@csi/shared';

export function parseUpcomingEvents(payload: unknown) {
  const result = PaginatedEventsResponseSchema.safeParse(payload);
  if (!result.success) return null;
  const events = result.data.data;
  if (events.some((event) => !event.slug.trim() || !event.title.trim())) return null;
  return events;
}

export function parsePublicStatus(payload: unknown, now = Date.now()) {
  const result = publicStatusResponseSchema.safeParse(payload);
  if (!result.success) return null;
  const { aggregates, membership_drive: drive } = result.data;
  const open = drive.is_open && !!drive.opens_at && !!drive.closes_at &&
    Date.parse(drive.opens_at) <= now && now <= Date.parse(drive.closes_at);
  return {
    open,
    message: open ? drive.message : 'Membership enrollment is closed.',
    metrics: [
      { label: 'Active members', value: aggregates.active_members },
      { label: 'Events', value: aggregates.total_events },
      { label: 'Active certificates', value: aggregates.certificates_issued },
    ],
  };
}
