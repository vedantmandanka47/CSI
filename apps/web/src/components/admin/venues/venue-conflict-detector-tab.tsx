'use client';

import React from 'react';
import type { VenueDetail, ConflictCheckResponse } from '@csi/shared';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

interface VenueConflictDetectorTabProps {
  venues: VenueDetail[];
  selectedVenueId: string;
  setSelectedVenueId: (id: string) => void;
  selectedVenueObj?: VenueDetail;
  startTime: string;
  setStartTime: (val: string) => void;
  endTime: string;
  setEndTime: (val: string) => void;
  checkingConflict: boolean;
  conflictResult: ConflictCheckResponse | null;
  setConflictResult: (res: ConflictCheckResponse | null) => void;
  conflictError: string | null;
  onCheckConflict: () => Promise<void>;
  eventTitle: string;
  setEventTitle: (val: string) => void;
  eventSlug: string;
  setEventSlug: (val: string) => void;
  eventCategory: string;
  setEventCategory: (val: string) => void;
  eventCapacity: number;
  setEventCapacity: (val: number) => void;
  eventDesc: string;
  setEventDesc: (val: string) => void;
  bookingEvent: boolean;
  bookingSuccess: string | null;
  onBookEvent: (e: React.FormEvent) => Promise<void>;
}

export function VenueConflictDetectorTab({
  venues,
  selectedVenueId,
  setSelectedVenueId,
  selectedVenueObj,
  startTime,
  setStartTime,
  endTime,
  setEndTime,
  checkingConflict,
  conflictResult,
  setConflictResult,
  conflictError,
  onCheckConflict,
  eventTitle,
  setEventTitle,
  eventSlug,
  setEventSlug,
  eventCategory,
  setEventCategory,
  eventCapacity,
  setEventCapacity,
  eventDesc,
  setEventDesc,
  bookingEvent,
  bookingSuccess,
  onBookEvent,
}: VenueConflictDetectorTabProps) {
  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-5">
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="font-display text-base font-bold text-text flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <span>Venue Availability Checker</span>
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Evaluates time-window feasibility against active events before attempting database transactions.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                Select Venue:
              </label>
              <select
                value={selectedVenueId}
                onChange={(e) => {
                  setSelectedVenueId(e.target.value);
                  setConflictResult(null);
                }}
                className="mt-1.5 w-full rounded-md border border-border bg-surface p-2.5 text-xs font-semibold text-text focus:border-primary focus:outline-none"
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.building} • {v.capacity} seats) {!v.is_available ? '⚠️ Under Maintenance' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                Proposed Start Time (ISO):
              </label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setConflictResult(null);
                }}
                className="mt-1.5 w-full rounded-md border border-border bg-surface p-2 text-xs font-medium text-text focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                Proposed End Time (ISO):
              </label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setConflictResult(null);
                }}
                className="mt-1.5 w-full rounded-md border border-border bg-surface p-2 text-xs font-medium text-text focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => void onCheckConflict()}
              disabled={checkingConflict || !selectedVenueId || !startTime || !endTime}
              className="w-full rounded-md bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {checkingConflict ? 'Querying Availability...' : 'Check Availability'}
            </button>
          </div>

          {conflictError && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
              <XCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>{conflictError}</span>
            </div>
          )}

          {conflictResult && (
            <div
              className={`mt-4 rounded-lg border p-4 shadow-sm ${
                conflictResult.available
                  ? 'border-success/30 bg-success/10 text-success'
                  : 'border-danger/30 bg-danger/10 text-danger'
              }`}
            >
              <div className="flex items-center gap-2">
                {conflictResult.available ? (
                  <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                )}
                <h4 className="font-display text-sm font-bold">
                  {conflictResult.available ? 'Venue Available' : 'Double-Booking Conflict Detected'}
                </h4>
              </div>
              <p className="mt-1.5 text-xs text-text">{conflictResult.message}</p>

              {conflictResult.conflicting_event && (
                <div className="mt-3 rounded border border-danger/20 bg-surface p-2.5 text-xs text-text">
                  <div className="font-semibold text-danger">Existing Event:</div>
                  <div className="mt-0.5 font-medium">{conflictResult.conflicting_event.title}</div>
                  <div className="mt-0.5 text-[11px] text-text-muted">
                    {new Date(conflictResult.conflicting_event.starts_at).toLocaleString()} –{' '}
                    {new Date(conflictResult.conflicting_event.ends_at).toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {selectedVenueObj && (
          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm text-xs space-y-2">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-text-muted">
              Venue Profile: {selectedVenueObj.name}
            </h4>
            <div className="flex justify-between py-1 border-b border-border/40">
              <span className="text-text-muted">Building & Room:</span>
              <span className="font-medium text-text">
                {selectedVenueObj.building} {selectedVenueObj.room_number ? `(${selectedVenueObj.room_number})` : ''}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-border/40">
              <span className="text-text-muted">Max Capacity:</span>
              <span className="font-semibold text-text">{selectedVenueObj.capacity} seats</span>
            </div>
            <div className="flex justify-between py-1 border-b border-border/40">
              <span className="text-text-muted">Current Status:</span>
              <span className={`font-semibold ${selectedVenueObj.is_available ? 'text-success' : 'text-warning'}`}>
                {selectedVenueObj.is_available ? 'Operational' : 'Maintenance'}
              </span>
            </div>
            {selectedVenueObj.notes && (
              <div className="pt-1">
                <span className="text-text-muted">Internal Notes:</span>
                <p className="text-text italic mt-0.5">{selectedVenueObj.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-6 lg:col-span-7">
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="font-display text-base font-bold text-text flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            <span>Schedule Event in Verified Venue</span>
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Saves directly into PostgreSQL events table. Protected by native exclusion constraint (SQLSTATE 23P01).
          </p>

          {bookingSuccess && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/10 p-4 text-xs text-success">
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">Reservation Confirmed</h4>
                <p className="mt-0.5 text-text">{bookingSuccess}</p>
              </div>
            </div>
          )}

          <form onSubmit={onBookEvent} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-text">Event Title:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Linux Kernel Deep Dive"
                  value={eventTitle}
                  onChange={(e) => {
                    setEventTitle(e.target.value);
                    if (!eventSlug) {
                      setEventSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, ''),
                      );
                    }
                  }}
                  className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text">Unique URL Slug:</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. linux-kernel-deep-dive"
                  value={eventSlug}
                  onChange={(e) => setEventSlug(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-surface p-2 font-mono text-xs text-text focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-text">Category:</label>
                <select
                  value={eventCategory}
                  onChange={(e) => setEventCategory(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs font-medium text-text focus:border-primary focus:outline-none"
                >
                  <option value="workshop">Workshop</option>
                  <option value="seminar">Seminar</option>
                  <option value="hackathon">Hackathon</option>
                  <option value="competition">Competition</option>
                  <option value="tech_talk">Tech Talk</option>
                  <option value="cultural">Cultural</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text">
                  Expected Capacity (Max {selectedVenueObj?.capacity ?? 100}):
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedVenueObj?.capacity ?? 500}
                  value={eventCapacity}
                  onChange={(e) => setEventCapacity(parseInt(e.target.value, 10) || 1)}
                  className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text">Event Overview:</label>
              <textarea
                rows={3}
                placeholder="Provide an overview of the event..."
                value={eventDesc}
                onChange={(e) => setEventDesc(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-border/80 bg-surface-raised p-3 text-xs text-text-muted flex items-center justify-between">
              <div>
                <span className="font-semibold text-text">Assigned Venue:</span>{' '}
                {selectedVenueObj?.name ?? 'None'}
              </div>
              <div>
                <span className="font-semibold text-text">Window:</span>{' '}
                {startTime ? new Date(startTime).toLocaleDateString() : '—'}
              </div>
            </div>

            <button
              type="submit"
              disabled={bookingEvent || !conflictResult?.available || !eventTitle.trim() || !eventSlug.trim()}
              className="w-full rounded-md bg-primary py-3 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {bookingEvent ? (
                'Registering Event...'
              ) : !conflictResult ? (
                'Verify Availability Above Before Booking'
              ) : !conflictResult.available ? (
                'Cannot Book: Schedule Conflict Detected'
              ) : (
                <>
                  <span>Confirm & Book Venue</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
