'use client';
import { MotionInput, MotionButton } from '@/components/ui/motion-controls';

import { FilterToolbar } from '@/components/ui/data-view';
import React from 'react';
import { Search, CalendarDays } from 'lucide-react';

interface EventFiltersProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  selectedStatus: 'upcoming' | 'past' | 'all';
  onStatusChange: (status: 'upcoming' | 'past' | 'all') => void;
}

const CATEGORIES = [
  { id: '', label: 'All categories' },
  { id: 'workshop', label: 'Workshops' },
  { id: 'hackathon', label: 'Hackathons' },
  { id: 'seminar', label: 'Seminars' },
  { id: 'tech_talk', label: 'Tech Talks' },
  { id: 'competition', label: 'Competitions' },
];

export function EventFilters({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
}: EventFiltersProps) {
  return (
    <div className="space-y-5 rounded-2xl bg-surface p-4 sm:p-6">
      {/* Top row: Status Tabs & Search Bar & Calendar export */}
      <FilterToolbar>
        {/* Status Tabs */}
        <div className="inline-flex flex-wrap rounded-xl border border-border bg-surface-raised p-1 text-xs font-medium">
          <MotionButton
            type="button"
            aria-pressed={selectedStatus === 'upcoming'}
            onClick={() => onStatusChange('upcoming')}
            className={`md-chip rounded-pill min-h-10 px-3 py-1.5 ${
              selectedStatus === 'upcoming'
                ? 'bg-primary-container font-semibold text-on-primary-container'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Upcoming
          </MotionButton>
          <MotionButton
            type="button"
            aria-pressed={selectedStatus === 'past'}
            onClick={() => onStatusChange('past')}
            className={`md-chip rounded-pill min-h-10 px-3 py-1.5 ${
              selectedStatus === 'past'
                ? 'bg-primary-container font-semibold text-on-primary-container'
                : 'text-text-muted hover:text-text'
            }`}
          >
            Past
          </MotionButton>
          <MotionButton
            type="button"
            aria-pressed={selectedStatus === 'all'}
            onClick={() => onStatusChange('all')}
            className={`md-chip rounded-pill min-h-10 px-3 py-1.5 ${
              selectedStatus === 'all'
                ? 'bg-primary-container font-semibold text-on-primary-container'
                : 'text-text-muted hover:text-text'
            }`}
          >
            All events
          </MotionButton>
        </div>

        {/* Search input & Calendar actions */}
        <div className="flex items-center gap-3">
          <div className="relative min-w-0 flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
            <MotionInput
              type="search"
              maxLength={100}
              aria-label="Search event titles and descriptions"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search events"
              className="w-full rounded-lg border-[1.5px] border-control bg-surface pl-9 pr-3 py-1.5 text-base text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <a
            href="/api/calendar/feed.ics"
            download="csi-gcet-feed.ics"
            title="Subscribe to iCalendar Feed (RFC 5545)"
            className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-border bg-surface-raised px-3 py-1.5 text-xs font-semibold text-text hover:bg-surface hover:border-border-strong transition-colors"
          >
            <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span className="hidden sm:inline">Subscribe (.ics)</span>
          </a>
        </div>
      </FilterToolbar>

      {/* Bottom row: Category Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border text-xs">
        <span className="text-text-muted text-xs font-medium mr-1">Category</span>
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <MotionButton
              aria-pressed={isActive}
              key={cat.id || 'all'}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              className={`md-chip rounded-pill min-h-10 px-3 py-1 text-md-label-md ${
                isActive
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'bg-surface-raised text-text-muted border border-border hover:text-text hover:bg-surface'
              }`}
            >
              {cat.label}
            </MotionButton>
          );
        })}
      </div>
    </div>
  );
}
