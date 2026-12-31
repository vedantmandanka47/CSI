'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { PublicEventSummary } from '@csi/shared';
import { apiClient } from '@/lib/api-client';
import { EventCard } from '@/components/ui/event-card';
import { EventFilters } from '@/components/events/event-filters';
import { CardSkeletons, Progress, EmptyState, RetryPanel } from '@/components/ui/feedback';
import { SectionHeader } from '@/components/ui/section-header';
import { Pagination } from '@/components/ui/data-view';
import { Button } from '@/components/ui/button';

type CalendarProps = {
  initial: { data: PublicEventSummary[]; meta: { total_pages: number } } | null;
};
export default function CalendarPage({ initial }: CalendarProps) {
  return (
    <Suspense fallback={<CardSkeletons label="Loading events" />}>
      <Calendar initial={initial} />
    </Suspense>
  );
}

function Calendar({ initial }: CalendarProps) {
  const filters = useSearchParams();
  const [events, setEvents] = useState<PublicEventSummary[]>(initial?.data ?? []);
  const [isLoading, setIsLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  const [totalPages, setTotalPages] = useState(initial?.meta.total_pages ?? 1);
  const [retry, setRetry] = useState(0);
  const searchQuery = filters.get('q') ?? '';
  const selectedCategory = filters.get('category') ?? '';
  const status = filters.get('status');
  const selectedStatus = status === 'past' || status === 'all' ? status : 'upcoming';
  const requestedPage = Number(filters.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  function updateFilter(name: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (name !== 'page') next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    window.history.replaceState(null, '', next.size ? `/events?${next}` : '/events');
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      const params = new URLSearchParams({ status: selectedStatus, page: String(page) });
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (selectedCategory) params.set('category', selectedCategory);
      try {
        const res = await apiClient.get<{
          data: PublicEventSummary[];
          meta: { total_pages: number };
        }>(`/events?${params}`, { signal, cache: 'no-store' });
        if (signal.aborted) return;
        if (!Array.isArray(res?.data) || !Number.isInteger(res.meta?.total_pages)) {
          throw new Error('Event results are unavailable. Please try again.');
        }
        setEvents(res.data);
        setTotalPages(res.meta.total_pages);
        if (page > 1 && page > res.meta.total_pages)
          updateFilter('page', String(Math.max(1, res.meta.total_pages)));
      } catch (err) {
        if (!signal.aborted)
          setError(err instanceof Error ? err.message : 'Failed to load events.');
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, searchQuery, selectedCategory, selectedStatus, retry]);

  function clearFilters() {
    window.history.replaceState(null, '', '/events');
  }

  return (
    <div className="public-feedback mx-auto chapter-intro max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <SectionHeader as="h1" title="Event calendar" />
      <EventFilters
        searchQuery={searchQuery}
        onSearchChange={(value) => updateFilter('q', value)}
        selectedCategory={selectedCategory}
        onCategoryChange={(value) => updateFilter('category', value)}
        selectedStatus={selectedStatus}
        onStatusChange={(value) => updateFilter('status', value)}
      />
      <div className="calendar-results relative" aria-busy={isLoading}>
        {isLoading && events.length > 0 && (
          <div className="absolute inset-x-0 -top-4">
            <Progress label="Loading events" />
          </div>
        )}
        <div className="calendar-content" inert={isLoading && !!events.length}>
          {error ? (
            <RetryPanel message={error} onRetry={() => setRetry((n) => n + 1)} />
          ) : isLoading && !events.length ? (
            <CardSkeletons label="Loading events" />
          ) : events.length ? (
            <div className="space-y-4">
              <p role="status" className="text-sm text-text-muted">
                Showing {events.length} {events.length === 1 ? 'event' : 'events'}
              </p>
              <div className="event-collection grid gap-4">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={(n) => updateFilter('page', String(n))}
                disabled={isLoading}
              />
            </div>
          ) : (
            <EmptyState title="No events found">
              {(searchQuery || selectedCategory || selectedStatus !== 'upcoming') && (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear all filters
                </Button>
              )}
            </EmptyState>
          )}
        </div>
      </div>
    </div>
  );
}
