'use client';

import './registration.css';
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { registrationAvailable } from '@/lib/event-navigation';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Artwork } from '@/components/events/artwork';
import { GuestPass } from './guest-pass';
import { PublicEventDetail, RegistrationStatus } from '@csi/shared';
import { Input } from '@/components/ui/field';
import { Button, ButtonLink } from '@/components/ui/button';
import { Notice } from '@/components/ui/feedback';
import { ApiError, apiClient } from '@/lib/api-client';
import { useAuth } from '@/components/auth-context';
import { formatEventDateTime } from '@/lib/utils';
import {
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  Clock,
  ArrowLeft,
  CalendarDays,
  Loader2,
} from 'lucide-react';

export default function EventDetailPage({ initial }: { initial: PublicEventDetail | null }) {
  const params = useParams();
  const slug = params?.slug as string;

  const { user, isAuthenticated, isLoading: checkingSession } = useAuth();

  const [event, setEvent] = useState<PublicEventDetail | null>(initial);
  const [isLoading, setIsLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState(false);

  // Registration form state
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestCollege, setGuestCollege] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestComplete, setGuestComplete] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [guestConsent, setGuestConsent] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (actionError || actionSuccess)
      result.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [actionError, actionSuccess]);

  const fetchEvent = useCallback(
    async (signal?: AbortSignal) => {
      if (!slug) return;
      setIsLoading(true);
      setFailed(false);
      setMissing(false);

      try {
        const res = await apiClient.get<{ data: PublicEventDetail }>(
          `/events/${encodeURIComponent(slug)}`,
          {
            signal,
            cache: 'no-store',
          },
        );
        if (!signal?.aborted) setEvent(res.data);
      } catch (err: unknown) {
        if (signal?.aborted) return;
        setMissing(err instanceof ApiError && err.status === 404);
        setFailed(true);
      } finally {
        if (!signal?.aborted) setIsLoading(false);
      }
    },
    [slug],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchEvent(controller.signal);
    return () => controller.abort();
  }, [fetchEvent]);

  // Handle member registration
  const handleMemberRegister = async () => {
    if (!event || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await apiClient.post<{ data: { status: RegistrationStatus; message: string } }>(
        `/events/${event.id}/register`,
        {},
      );
      setActionSuccess(res.data.message);
      await fetchEvent();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle registration cancellation
  const handleCancelRegistration = async () => {
    if (!event || isSubmitting) return;
    if (!confirm('Are you sure you want to cancel your registration?')) return;

    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await apiClient.post<{ message: string }>(`/events/${event.id}/cancel`, {});
      setActionSuccess(res.message);
      await fetchEvent();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Cancellation failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle guest registration
  const handleGuestRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || isSubmitting || guestComplete) return;
    setFieldErrors({});
    if (!guestConsent) {
      setActionError('Please confirm your consent to register as a guest.');
      return;
    }

    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const payload = {
        name: guestName.trim(),
        email: guestEmail.trim().toLowerCase(),
        college: guestCollege.trim(),
        phone: guestPhone.trim(),
        consent_data_processing: true,
      };

      const res = await apiClient.post<{ data: { status: RegistrationStatus; message: string } }>(
        `/events/${event.id}/guests`,
        payload,
      );
      setActionSuccess(res.data.message);
      setGuestComplete(true);
      setGuestName('');
      setGuestEmail('');
      setGuestCollege('');
      setGuestPhone('');
      setGuestConsent(false);
      await fetchEvent();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields);
      setActionError(err instanceof Error ? err.message : 'Guest registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!event && (isLoading || checkingSession)) {
    return (
      <div
        role="status"
        className="public-feedback registration-page mx-auto max-w-6xl px-4 py-16 text-center space-y-4"
      >
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm text-text-muted">Loading event details...</p>
      </div>
    );
  }

  if (failed || !event) {
    return (
      <div className="public-feedback registration-page mx-auto max-w-6xl space-y-4 px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">
          {missing ? 'Event not found' : 'Event unavailable'}
        </h1>
        <p role="alert" className="text-sm text-text-muted">
          {missing
            ? 'Check the link or look for another event.'
            : 'We couldn’t load the event details. Please try again.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {!missing && <Button onClick={() => void fetchEvent()}>Try again</Button>}
          <ButtonLink href="/events" variant="secondary">
            Back to calendar
          </ButtonLink>
        </div>
      </div>
    );
  }

  const formattedDateTime = formatEventDateTime(event.starts_at, event.ends_at);

  const canRegister = registrationAvailable(event);
  return (
    <div className="public-feedback registration-page mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8 [overflow-wrap:anywhere]">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-text-muted">
        <Link
          href="/events"
          className="md-action inline-flex min-h-11 items-center gap-1 px-3 text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Events
        </Link>
        <span>/</span>
        <span className="truncate text-text font-medium">{event.title}</span>
      </nav>

      {/* Main Header Card */}
      <div className="rounded-2xl bg-surface-raised p-5 sm:p-9 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-semibold capitalize text-primary-hover">
              {event.category.replace('_', ' ')}
            </span>
            {canRegister && event.is_full ? (
              <span className="rounded-full border border-accent/20 bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                Waitlist Only
              </span>
            ) : canRegister ? (
              <span className="rounded-full border border-success/20 bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
                Registration Open
              </span>
            ) : (
              <span className="rounded-full border-[1.5px] border-border bg-surface-raised px-2.5 py-0.5 text-xs font-semibold text-text-muted">
                Registration closed
              </span>
            )}
          </div>

          <a
            href={`/api/events/${event.id}/ics`}
            download={`${event.slug}.ics`}
            className="md-action inline-flex min-h-11 items-center gap-1.5 rounded-pill border-[1.5px] border-border bg-surface-raised px-3 py-1.5 text-xs font-semibold text-text hover:bg-surface hover:border-border-strong transition-colors"
          >
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
            Add to Calendar (.ics)
          </a>
        </div>

        <div className="space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-text">
            {event.title}
          </h1>

          <div className="event-facts grid grid-cols-1 md:grid-cols-3 gap-2 text-xs sm:text-sm">
            <div className="flex items-start gap-3 rounded-lg border-[1.5px] border-border bg-surface-raised p-3">
              <Calendar className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="block font-semibold text-text">Schedule</span>
                <span className="text-xs text-text-muted leading-tight">{formattedDateTime}</span>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border-[1.5px] border-border bg-surface-raised p-3">
              <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="block font-semibold text-text">Venue</span>
                <span className="text-xs text-text-muted">
                  {event.venue?.name || 'To be announced'}
                </span>
                {event.venue?.map_url && (
                  <a
                    href={event.venue.map_url}
                    target="_blank"
                    rel="noreferrer"
                    className="md-action inline-flex items-center px-2 min-h-11 text-xs text-primary mt-0.5"
                  >
                    View Campus Map &rarr;
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border-[1.5px] border-border bg-surface-raised p-3">
              <Users className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="block font-semibold text-text">Seats</span>
                <span className="text-xs text-text-muted">
                  {event.external
                    ? 'Capacity ' + event.capacity
                    : event.registered_count + ' / ' + event.capacity + ' seats filled'}
                </span>
                {!event.external && (
                  <div className="mt-1.5 h-1.5 w-full bg-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{
                        width: `${Math.min(100, (event.registered_count / event.capacity) * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Artwork url={event.poster_url} title={event.title} />
      {/* Description & Registration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Detailed Overview */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border-[1.5px] border-border bg-surface p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-lg font-bold text-text">Event Overview</h2>
            <div className="prose prose-sm max-w-none text-text-muted leading-relaxed whitespace-pre-line text-sm sm:text-base">
              {event.description}
              {event.skills?.length ? (
                <p className="mt-4">
                  <strong>Skills covered</strong> · {event.skills.join(', ')}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/* Right: Registration Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border-[1.5px] border-border bg-surface p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-text">Event Registration</h2>
              {!canRegister && <p className="text-sm text-text-muted">Registration is closed.</p>}
            </div>

            {(actionSuccess || (actionError && isAuthenticated)) && (
              <div className="registration-response" ref={result}>
                {actionSuccess && <Notice>{actionSuccess}</Notice>}
                {actionError && <Notice error>{actionError}</Notice>}
              </div>
            )}

            {/* Authenticated Flow */}
            {checkingSession || (isLoading && !isSubmitting) ? (
              <p role="status">Checking registration…</p>
            ) : event.external ? (
              <div className="space-y-4">
                <p>{event.eligibility}</p>
                <p>{event.walk_ins ? 'Walk-ins welcome.' : 'Advance registration required.'}</p>
                <p className="text-sm text-text-muted">
                  The organizer handles individual and team registration, availability and
                  waitlists.
                </p>
                {event.registration_opens_at && (
                  <p>Opens {new Date(event.registration_opens_at).toLocaleString()}</p>
                )}
                {event.registration_closes_at && (
                  <p>Closes {new Date(event.registration_closes_at).toLocaleString()}</p>
                )}
                {canRegister && event.registration_url && (
                  <a
                    className="md-action block rounded-pill bg-primary text-primary-foreground text-center p-3 font-bold"
                    href={event.registration_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Register with organizer ↗
                  </a>
                )}
                <GuestPass id={event.id} end={event.ends_at} />
              </div>
            ) : user?.applicant ? (
              <Notice>Member registration is available after membership approval.</Notice>
            ) : isAuthenticated ? (
              <div className="space-y-4">
                {event.user_registration_status === RegistrationStatus.REGISTERED ? (
                  <div className="rounded-lg border border-success/20 bg-success/10 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-success">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Registration Confirmed
                    </div>
                    <p className="text-xs text-text-muted">
                      You are confirmed to attend as a member of CSI GCET. Present your membership
                      QR code at the entrance session.
                    </p>
                    <Button
                      variant="secondary"
                      isLoading={isSubmitting}
                      loadingText="Processing…"
                      onClick={() => void handleCancelRegistration()}
                      className="w-full text-danger"
                    >
                      Cancel Registration
                    </Button>
                  </div>
                ) : event.user_registration_status === RegistrationStatus.WAITLISTED ? (
                  <div className="rounded-lg border border-accent/20 bg-accent/10 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      Waitlisted
                    </div>
                    <p className="text-xs text-text-muted">
                      You are currently on the waitlist. If a registered attendee cancels, you will
                      be automatically promoted.
                    </p>
                    <Button
                      variant="secondary"
                      isLoading={isSubmitting}
                      loadingText="Processing…"
                      onClick={() => void handleCancelRegistration()}
                      className="w-full text-danger"
                    >
                      Cancel Waitlist Position
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-lg border-[1.5px] border-border bg-surface-raised p-3 text-xs space-y-1">
                      <span className="font-semibold text-text">Member Account:</span>
                      <p className="text-text-muted">
                        {user?.full_name} ({user?.email})
                      </p>
                    </div>

                    <Button
                      className="w-full"
                      disabled={!canRegister}
                      isLoading={isSubmitting}
                      loadingText="Processing…"
                      onClick={() => void handleMemberRegister()}
                    >
                      {!canRegister
                        ? 'Registration closed'
                        : event.is_full
                          ? 'Join Member Waitlist'
                          : 'Register as Member'}
                    </Button>
                  </div>
                )}
              </div>
            ) : canRegister && !guestComplete ? (
              <div className="space-y-5">
                <ButtonLink href={`/login?redirect=/events/${event.slug}`} className="w-full">
                  Sign in as a member
                </ButtonLink>
                <form
                  onSubmit={handleGuestRegister}
                  className="space-y-4 border-t border-border pt-5"
                >
                  <h3 className="font-display text-lg font-bold">Register as a guest</h3>
                  <Input
                    id="guest-name"
                    label="Full name"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    error={fieldErrors.name?.[0]}
                  />
                  <Input
                    id="guest-email"
                    label="Email"
                    type="email"
                    required
                    autoComplete="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    error={fieldErrors.email?.[0]}
                  />
                  <Input
                    id="guest-college"
                    label="College"
                    required
                    minLength={2}
                    maxLength={150}
                    autoComplete="organization"
                    value={guestCollege}
                    onChange={(e) => setGuestCollege(e.target.value)}
                    error={fieldErrors.college?.[0]}
                  />
                  <Input
                    id="guest-phone"
                    label="Phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    minLength={8}
                    maxLength={20}
                    pattern="[0-9+ \-]{8,20}"
                    hint="Use digits, spaces, a plus sign or hyphens."
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    error={fieldErrors.phone?.[0]}
                  />
                  <div className="flex items-start gap-2 pt-1">
                    <input
                      id="guest-consent"
                      type="checkbox"
                      required
                      checked={guestConsent}
                      onChange={(e) => setGuestConsent(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary"
                    />
                    <label
                      htmlFor="guest-consent"
                      className="text-xs text-text-muted leading-tight"
                    >
                      I consent to CSI GCET Student Branch processing my contact details for this
                      event in accordance with our{' '}
                      <Link href="/privacy" className="rounded-md underline text-primary">
                        Privacy Policy
                      </Link>
                      .
                    </label>
                  </div>

                  {actionError && (
                    <div className="registration-response" ref={result}>
                      <Notice error>{actionError}</Notice>
                    </div>
                  )}
                  <Button
                    type="submit"
                    className="w-full"
                    isLoading={isSubmitting}
                    loadingText="Submitting…"
                    disabled={!guestConsent || !canRegister}
                  >
                    {event.is_full ? 'Join Guest Waitlist' : 'Register as Guest'}
                  </Button>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
