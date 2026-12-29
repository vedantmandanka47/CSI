import {StructuredData} from '@/components/structured-data';
import {faqItems} from '@/content/faq';
import { publicMetadata, siteOrigin } from '@/lib/site-metadata';
import React from 'react';
import Link from 'next/link';
import { AccountActions } from '@/components/auth/account-actions';
import { activities } from '@/content/landing';
import { HeroLattice } from '@/components/landing/hero-lattice';
import { HomeCue } from '@/components/landing/home-cue';
import '@/styles/home-prototype.css';
import { DriveProvider, DriveLabel, DriveDetails } from '@/components/landing/drive-status';
import { Counter } from '@/components/landing/counter';
import { FaqSection } from '@/components/landing/faq-section';
import { Card } from '@/components/ui/card';
import { EventCard } from '@/components/ui/event-card';
import { SectionHeader } from '@/components/ui/section-header';
import { CommitteeGrid } from '@/components/landing/committee-grid';
import { Code2, Trophy, Mic2, Award } from 'lucide-react';
import { parsePublicStatus, parseUpcomingEvents } from '@/lib/public-data';

const activityIcons = { workshops: Code2, sprints: Trophy, keynotes: Mic2, credentials: Award };

export const metadata = publicMetadata(
  '/',
  'CSI GCET SB — Computer Society of India GCET Student Branch',
  'Official web platform of Computer Society of India Student Branch at G H Patel College of Engineering & Technology, Vallabh Vidyanagar.',
);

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
    url: siteOrigin,
    logo: new URL('/brand/csi-logo.png', siteOrigin).href,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Vallabh Vidyanagar',
      addressRegion: 'Gujarat',
      postalCode: '388120',
      addressCountry: 'IN',
    },
  };

  return (
    <DriveProvider initial={status}>
      <StructuredData value={jsonLd}/>
      <StructuredData value={{'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqItems.map(item=>({'@type':'Question',name:item.question,acceptedAnswer:{'@type':'Answer',text:item.answer}}))}}/>

      <div className="relative flex flex-col">
        {/* Section 1: Hero */}
        <section
          id="hero"
          className="chapter-hero relative isolate flex items-center"
        >
          <HeroLattice />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
              <div className="lg:col-span-7 space-y-6 text-left">
                <DriveLabel />

                {/* Student-Voice Headline */}
                <h1 className="font-display text-4xl font-bold tracking-tight text-text sm:text-5xl lg:text-[clamp(2.5rem,4vw,4.75rem)] leading-[1.08]">
                  Learn it. Build it.{' '}
                  <span className="block text-primary">Ship it. Together.</span>
                </h1>

                {/* Short Subline */}
                <p className="max-w-xl text-sm leading-relaxed text-text-muted sm:text-base">
                  The student tech community at GCET. Join hands-on workshops, weekend hackathons,
                  and peer engineering sessions across CE and IT.
                </p>

                <AccountActions />
              </div>

              {/* Right Column: Live Next Event Card */}
              <div className="relative min-w-0 lg:col-span-5">
                <HomeCue />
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

        <div className="mx-auto w-full max-w-7xl chapter-body px-4 sm:px-6 lg:px-8">
          <section id="events" className="space-y-6 py-8">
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

          <section id="about" className="space-y-6 py-8">
            <SectionHeader title="CSI at GCET" description="At G H Patel College of Engineering & Technology, our student branch connects the Computer Society of India’s national network with campus workshops, competitions and student projects."
              actionLabel="Our chapter" actionHref="/about" />
            {status ? <Counter metrics={status.metrics} /> : (
              <p className="text-sm text-text-muted">Branch statistics are temporarily unavailable.</p>
            )}
          </section>

          <section id="activities" className="space-y-6 py-8">
            <SectionHeader title="What members can do" />
            <div className="chapter-tiles grid sm:grid-cols-2">
              {activities.map((activity) => {
                const Icon = activityIcons[activity.id];
                return (
                  <Card key={activity.id} className="space-y-3">
                    <h3 className="flex items-center gap-3 font-display text-lg font-bold">
                      <Icon aria-hidden="true" className="size-12 shrink-0 rounded-lg bg-primary-container p-3 text-on-primary-container" />{activity.title}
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

          <section id="team" className="space-y-6 py-8">
            <SectionHeader title="Meet the committees" actionHref="/team" actionLabel="See all teams and roles" />
            <CommitteeGrid preview />
          </section>

          <section id="faq" className="grid items-start gap-8 py-12 sm:py-16 lg:grid-cols-[1fr_2fr]">
            <SectionHeader title="Frequently asked questions" />
            <FaqSection />
          </section>
        </div>

        <section id="join" className="m-4 rounded-2xl bg-primary-container text-on-primary-container sm:m-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <DriveDetails />
            <AccountActions inverted />
          </div>
        </section>
      </div>
    </DriveProvider>
  );
}
