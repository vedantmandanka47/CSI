import React from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export interface EventCardData {
  slug: string;
  title: string;
  category?: string;
  dateLabel: string;
  venueLabel?: string;
  isRegistrationOpen?: boolean;
  isFull?: boolean;
}

interface EventCardProps {
  event: EventCardData;
  featured?: boolean;
}

export function EventCard({ event, featured = false }: EventCardProps) {
  return (
    <Card interactive className="flex flex-col justify-between space-y-5">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={featured ? 'primary' : 'default'} mono>
            {featured ? 'NEXT EVENT' : (event.category ?? 'EVENT').replace('_', ' ').toUpperCase()}
          </Badge>
          {event.isRegistrationOpen && event.isFull ? (
            <Badge variant="accent">Waitlist</Badge>
          ) : event.isRegistrationOpen ? (
            <Badge variant="success">Open</Badge>
          ) : null}
        </div>

        <div className="space-y-2 text-left">
          <h3 className="font-display text-lg font-bold tracking-tight text-text leading-snug">
            {event.title}
          </h3>

          <div className="space-y-1.5 pt-1 text-xs text-text-muted">
            <div className="flex items-center gap-2 font-mono">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
              <span>{event.dateLabel}</span>
            </div>
            {event.venueLabel && (
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                <span>{event.venueLabel}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <Link
          href={event.slug ? `/events/${event.slug}` : '/events'}
          className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
        >
          <span>{event.isRegistrationOpen ? (event.isFull ? 'Join waitlist' : 'Register') : 'View event'}</span>
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </Link>
      </div>
    </Card>
  );
}
