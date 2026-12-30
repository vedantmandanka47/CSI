import {Artwork} from '../events/artwork';
import type { PublicEventSummary } from '@csi/shared';
import { Calendar, CalendarPlus, MapPin, Users } from 'lucide-react';
import { registrationAvailable } from '@/lib/event-navigation';
import { formatEventDateTime } from '@/lib/utils';
import { Badge } from './badge';
import { ButtonLink } from './button';
import { Card } from './card';

interface EventCardProps {
  event: PublicEventSummary;
  featured?: boolean;
  heading?: 'h2' | 'h3';
}

export function EventCard({ event, featured, heading: Heading = 'h2' }: EventCardProps) {
  const open = registrationAvailable(event);
  const status = !open ? 'Registration closed' : event.is_full ? 'Waitlist' : 'Open';
  const action = !open ? 'View event' : event.is_full ? 'Join waitlist' : 'Register';

  return (
    <Card interactive className="flex min-w-0 flex-col gap-5 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs uppercase tracking-wider text-primary">
          {featured && 'Next event · '}{event.category.replaceAll('_', ' ')}
        </span>
        <Badge variant={!open ? 'default' : event.is_full ? 'accent' : 'success'}>{status}</Badge>
      </div>
      <Artwork url={event.poster_url} title={event.title}/>
      <div className="space-y-2">
        <Heading className="font-display text-xl font-bold tracking-tight">{event.title}</Heading>
        {!featured && <p className="line-clamp-3 text-sm leading-relaxed text-text-muted">{event.description}</p>}
      </div>
      <div className="mt-auto space-y-2 text-sm text-text-muted">
        <div className="flex items-start gap-2">
          <Calendar className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <time dateTime={event.starts_at}>{formatEventDateTime(event.starts_at, event.ends_at)}</time>
        </div>
        {event.venue && <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />{event.venue.name}
        </div>}
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!event.external && open && !event.is_full ? `${event.remaining_capacity} of ${event.capacity} seats left` : `Capacity: ${event.capacity}`}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <ButtonLink href={`/events/${event.slug}`} size="sm" aria-label={`${action} — ${event.title}`}>{action}</ButtonLink>
        <a href={`/api/events/${event.id}/ics`} download={`${event.slug}.ics`}
          aria-label={`Add to calendar — ${event.title}`} className="md-action inline-flex min-h-11 items-center gap-1.5 rounded-pill px-3 py-2 text-sm font-semibold text-primary">
          <CalendarPlus aria-hidden="true" className="h-4 w-4" />Add to calendar
        </a>
      </div>
    </Card>
  );
}
