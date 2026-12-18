import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuthAwareAction } from '@/components/landing/auth-action';
import { landingContent } from '@/content/landing';
import { HeroLattice } from '@/components/landing/hero-lattice';
import { Counter } from '@/components/landing/counter';
import { FaqSection } from '@/components/landing/faq-section';
import { Card } from '@/components/ui/card';
import { EventCard } from '@/components/ui/event-card';
import { SectionHeader } from '@/components/ui/section-header';
import { CommitteeGrid } from '@/components/landing/committee-grid';
import { Code2, Trophy, Mic2, Award } from 'lucide-react';
import { parsePublicStatus, parseUpcomingEvents } from '@/lib/public-data';

const activityIcons = { workshops: Code2, sprints: Trophy, keynotes: Mic2, credentials: Award };

export const metadata: Metadata = {
  title: 'CSI GCET SB — Computer Society of India GCET Student Branch',
  description:
    'Official web platform of Computer Society of India Student Branch at G H Patel College of Engineering & Technology, Vallabh Vidyanagar.',
};

async function getPublicData(path: string): Promise<unknown> {
  const apiUrl = process.env.API_INTERNAL_URL || 'http://localhost:4000';
  try {
    const response = await fetch(`${apiUrl}/api${path}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const [statusPayload, eventPayload] = await Promise.all([
    getPublicData('/public/status'),
    getPublicData('/events?status=upcoming&per_page=4'),
  ]);
  const status = parsePublicStatus(statusPayload);
  const events = parseUpcomingEvents(eventPayload);
  const [nextEvent, ...moreEvents] = events ?? [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Computer Society of India - GCET Student Branch',
    url: 'https://csi.gcet.ac.in',
    logo: 'https://csi.gcet.ac.in/brand/csi-logo.png',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Vallabh Vidyanagar',
      addressRegion: 'Gujarat',
      postalCode: '388120',
      addressCountry: 'IN',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="relative flex flex-col">
        {/* Section 1: Hero */}
        <section
          id="hero"
          className="relative isolate flex items-center border-b-[1.5px] border-border py-16 sm:py-24"
        >
          <HeroLattice />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-6 text-left">
                {/* Small Mono Status Line */}
                <div className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wider text-text-muted">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      status?.open ? 'bg-success' : 'bg-primary'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {status ? (status.open ? 'Membership enrollment open' : 'Membership enrollment closed')
                      : 'Membership status unavailable'}
                  </span>
                </div>

                {/* Student-Voice Headline */}
                <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-5xl lg:text-6xl leading-[1.08]">
                  Learn it. Build it.{' '}
                  <span className="block text-primary">Ship it. Together.</span>
                </h1>

                {/* Short Subline */}
                <p className="max-w-xl text-sm leading-relaxed text-text-muted sm:text-base">
                  The student tech community at GCET. Join hands-on workshops, weekend hackathons,
                  and peer engineering sessions across CE and IT.
                </p>

                <AuthAwareAction />
              </div>

              {/* Right Column: Live Next Event Card */}
              <div className="min-w-0 lg:col-span-5">
                {nextEvent ? (
                  <EventCard featured event={nextEvent} />
                ) : (
                  <Card className="space-y-3">
                    <h2 className="font-display text-xl font-bold">Upcoming events</h2>
                    <p className="text-sm text-text-muted">
                      {events ? 'No upcoming events are scheduled.' : 'Upcoming events are temporarily unavailable.'}
                    </p>
                    <Link href="/events" className="text-primary underline">View calendar</Link>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-7xl divide-y divide-border-strong px-4 sm:px-6 lg:px-8">
          <section id="events" className="space-y-7 py-12 sm:py-16">
            <SectionHeader title={moreEvents.length ? 'More upcoming events' : 'Event calendar'}
              actionHref="/events" actionLabel="Browse all events" />
            {moreEvents.length > 0 && (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {moreEvents.map((event) => <EventCard key={event.id} event={event} heading="h3" />)}
              </div>
            )}
            <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-primary">
              <Link href="/events?status=past" className="hover:underline">Explore past events</Link>
              <a href="/api/calendar/feed.ics" className="hover:underline">Subscribe to calendar (.ics)</a>
            </div>
          </section>

          <section id="about" className="space-y-7 py-12 sm:py-16">
            <SectionHeader title="CSI at GCET" description="At G H Patel College of Engineering & Technology, our student branch connects the Computer Society of India’s national network with campus workshops, competitions and student projects."
              actionLabel="Our chapter" actionHref="/about" />
            {status ? <Counter metrics={status.metrics} /> : (
              <p className="text-sm text-text-muted">Branch statistics are temporarily unavailable.</p>
            )}
          </section>

          <section id="activities" className="space-y-7 py-12 sm:py-16">
            <SectionHeader title="What members can do" />
            <div className="grid gap-5 sm:grid-cols-2">
              {landingContent.activities.items.map((activity) => {
                const Icon = activityIcons[activity.id as keyof typeof activityIcons] ?? Code2;
                return (
                  <Card key={activity.id} className="space-y-3">
                    <h3 className="flex items-center gap-3 font-display text-lg font-bold">
                      <Icon aria-hidden="true" className="h-6 w-6 shrink-0 text-primary" />{activity.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-text-muted">{activity.description}</p>
                    <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-3 text-xs font-medium">
                      {activity.deliverables.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />{item}
                        </li>
                      ))}
                    </ul>
                  </Card>
                );
              })}
            </div>
          </section>

          <section id="team" className="space-y-7 py-12 sm:py-16">
            <SectionHeader title="Meet the committees" actionHref="/team" actionLabel="See all teams and roles" />
            <CommitteeGrid preview />
          </section>

          <section id="faq" className="grid items-start gap-8 py-12 sm:py-16 lg:grid-cols-[1fr_2fr]">
            <SectionHeader title="Frequently asked questions" />
            <FaqSection />
          </section>
        </div>

        <section id="join" className="bg-auth-navy text-surface">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <SectionHeader inverted title="Branch membership"
              description={status?.message ?? 'Membership status is unavailable. Check back soon for enrollment dates.'} />
            <AuthAwareAction inverted />
          </div>
        </section>
      </div>
    </>
  );
}
