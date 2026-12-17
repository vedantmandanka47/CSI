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
import { formatEventDateTime } from '@/lib/utils';
import { parsePublicStatus, parseUpcomingEvents } from '@/lib/public-data';
import { registrationAvailable, upcomingEventPath } from '@/lib/event-navigation';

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
    getPublicData(upcomingEventPath),
  ]);
  const status = parsePublicStatus(statusPayload);
  const events = parseUpcomingEvents(eventPayload);
  const nextEvent = events?.[0];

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
          className="relative flex items-center border-b-[1.5px] border-border py-16 sm:py-24"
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
                  <span className="text-primary">Ship it. Together.</span>
                </h1>

                {/* Short Subline */}
                <p className="max-w-xl text-sm leading-relaxed text-text-muted sm:text-base">
                  The student tech community at GCET. Join hands-on workshops, weekend hackathons,
                  and peer engineering sessions across CE and IT.
                </p>

                <AuthAwareAction />
              </div>

              {/* Right Column: Live Next Event Card */}
              <div className="lg:col-span-5">
                {nextEvent ? (
                  <EventCard featured event={{
                    slug: nextEvent.slug,
                    title: nextEvent.title,
                    category: nextEvent.category,
                    dateLabel: formatEventDateTime(nextEvent.starts_at, nextEvent.ends_at),
                    venueLabel: nextEvent.venue?.name,
                    isRegistrationOpen: registrationAvailable(nextEvent),
                    isFull: nextEvent.is_full,
                  }} />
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

        {/* Section 2: About & Operational Aggregates */}
        <section id="about" className="scroll-mt-16 border-b border-border py-16 sm:py-20 bg-surface/30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-3xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-text sm:text-3xl">
                {landingContent.about.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs sm:text-sm leading-relaxed text-text-muted">
              <div className="rounded-lg border-[1.5px] border-border bg-surface p-6 space-y-2">
                <h3 className="font-display text-sm font-bold text-text">National Heritage (1965)</h3>
                <p>{landingContent.about.nationalHeritage}</p>
              </div>
              <div className="rounded-lg border-[1.5px] border-border bg-surface p-6 space-y-2">
                <h3 className="font-display text-sm font-bold text-text">GCET Student Chapter</h3>
                <p>{landingContent.about.gcetCharter}</p>
              </div>
            </div>

            {/* Aggregates Counter (Non-Personal Data) */}
            <div className="pt-4">
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-text-muted">
                {landingContent.about.statsHeading}
              </h3>
              {status ? <Counter metrics={status.metrics} /> : (
                <p className="text-sm text-text-muted">Branch statistics are temporarily unavailable.</p>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Technical Activities */}
        <section id="activities" className="scroll-mt-16 border-b border-border py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-3xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-text sm:text-3xl">
                {landingContent.activities.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {landingContent.activities.items.map((act) => (
                <div
                  key={act.id}
                  className="rounded-lg border-[1.5px] border-border bg-surface p-6 flex flex-col justify-between transition-all hover:border-primary/50"
                >
                  <div className="space-y-2">
                    <h3 className="font-display text-base font-bold text-text">{act.title}</h3>
                    <p className="text-xs leading-relaxed text-text-muted">{act.description}</p>
                  </div>
                  <ul className="mt-4 pt-4 border-t border-border/50 space-y-1.5 text-xs text-text-muted">
                    {act.deliverables.map((d) => (
                      <li key={d} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="events" className="scroll-mt-16 border-b border-border py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
            <h2 className="font-display text-2xl font-bold tracking-tight">Event calendar</h2>
            <div className="flex flex-wrap gap-5 text-sm text-primary underline">
              <Link href="/events">Browse upcoming events</Link>
              <Link href="/events?status=past">Explore past events</Link>
              <a href="/api/calendar/feed.ics">Subscribe to calendar</a>
            </div>
          </div>
        </section>

        {/* Membership enrollment */}
        {status?.open && (
          <section id="join" className="scroll-mt-16 border-b border-border py-16 sm:py-20 bg-surface/30">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="max-w-3xl">
                <h2 className="font-display text-2xl font-bold tracking-tight text-text sm:text-3xl">
                  {landingContent.join.title}
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-text-muted">
                  {landingContent.join.subtitle}
                </p>
              </div>

              {/* Membership Drive Banner */}
              <div className="rounded-xl border-[1.5px] border-primary/20 bg-primary/5 p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-block rounded bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                    Active Enrollment Window
                  </span>
                  <span className="text-xs font-medium text-primary">Window Open</span>
                </div>
                <p className="text-xs text-text leading-relaxed">
                  {status.message}
                </p>
              </div>

              {/* 3-Step Enrollment Sequence */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {landingContent.join.steps.map((st) => (
                  <div
                    key={st.step}
                    className="rounded-lg border-[1.5px] border-border bg-surface p-6 space-y-2"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {st.step}
                    </div>
                    <h3 className="font-display text-sm font-bold text-text pt-1">{st.title}</h3>
                    <p className="text-xs leading-relaxed text-text-muted">{st.detail}</p>
                  </div>
                ))}
              </div>

              <AuthAwareAction />
            </div>
          </section>
        )}

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="font-display text-2xl font-bold tracking-tight text-text sm:text-3xl">
                Frequently Asked Questions
              </h2>
              <p className="mt-1 text-xs text-text-muted">
                Guidelines for membership verification, attendance pass, and credentials
              </p>
            </div>

            <FaqSection />
          </div>
        </section>
      </div>
    </>
  );
}
