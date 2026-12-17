'use client';

import React from 'react';
import type { VenueDetail } from '@csi/shared';
import {
  Building2,
  MapPin,
  Users,
  ArrowRight,
  ExternalLink,
  Edit,
  Search,
} from 'lucide-react';

interface VenuesCatalogTabProps {
  venues: VenueDetail[];
  filteredVenues: VenueDetail[];
  loadingVenues: boolean;
  searchFilter: string;
  setSearchFilter: (val: string) => void;
  buildingFilter: string;
  setBuildingFilter: (val: string) => void;
  onSelectVenueForDetector: (venueId: string) => void;
  onOpenEdit: (venue: VenueDetail) => void;
}

export function VenuesCatalogTab({
  venues,
  filteredVenues,
  loadingVenues,
  searchFilter,
  setSearchFilter,
  buildingFilter,
  setBuildingFilter,
  onSelectVenueForDetector,
  onOpenEdit,
}: VenuesCatalogTabProps) {
  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
          <input
            type="text"
            placeholder="Search by name, building, or room number..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-xs text-text placeholder:text-text-muted focus:border-primary focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-text-muted">Building:</label>
          <select
            value={buildingFilter}
            onChange={(e) => setBuildingFilter(e.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text focus:border-primary focus:outline-none"
          >
            <option value="all">All Buildings</option>
            <option value="Main Block">Main Block</option>
            <option value="IT Block">IT Block</option>
            <option value="Mechanical Block">Mechanical Block</option>
            <option value="Electrical Block">Electrical Block</option>
          </select>
        </div>
      </div>

      {loadingVenues ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : filteredVenues.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center">
          <Building2 className="mx-auto h-12 w-12 text-text-muted" />
          <h3 className="mt-3 font-display text-base font-bold text-text">No Venues Found</h3>
          <p className="mt-1 text-xs text-text-muted">
            {venues.length === 0
              ? 'No campus facilities have been registered yet. Click "Add Venue" to create your first venue.'
              : 'No venues match the selected filters.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredVenues.map((v) => (
            <div
              key={v.id}
              className={`flex flex-col justify-between rounded-xl border bg-surface p-5 shadow-sm transition-all hover:shadow-md ${
                !v.is_active
                  ? 'border-border/50 opacity-60'
                  : !v.is_available
                  ? 'border-warning/30 bg-warning/5'
                  : 'border-border'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-text">{v.name}</h3>
                    <p className="text-xs text-text-muted">
                      {v.building} {v.room_number ? `• Room ${v.room_number}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        v.is_available
                          ? 'bg-success/10 text-success'
                          : 'bg-warning/20 text-warning'
                      }`}
                    >
                      {v.is_available ? 'Available' : 'Maintenance'}
                    </span>
                    {!v.is_active && (
                      <span className="rounded-full bg-surface-raised px-2 py-0.5 text-[10px] font-bold text-text-muted">
                        Archived
                      </span>
                    )}
                  </div>
                </div>

                {v.description && (
                  <p className="mt-2 text-xs text-text-muted line-clamp-2">{v.description}</p>
                )}

                <div className="mt-4 flex items-center gap-4 border-y border-border/50 py-2.5 text-xs text-text">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-primary" />
                    <span className="font-semibold">{v.capacity}</span>
                    <span className="text-text-muted">seats</span>
                  </div>
                  {v.map_url && (
                    <a
                      href={v.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-primary hover:underline"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>Campus Map</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="mt-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    Facilities & AV:
                  </span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {v.av_capabilities.length > 0 ? (
                      v.av_capabilities.map((cap) => (
                        <span
                          key={cap}
                          className="rounded-md border border-border bg-surface-raised px-2 py-0.5 text-[10px] font-medium text-text capitalize"
                        >
                          {cap.replace('_', ' ')}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] italic text-text-muted">Standard seating</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-3">
                <button
                  type="button"
                  onClick={() => onSelectVenueForDetector(v.id)}
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <span>Check Schedule</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenEdit(v)}
                  className="flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text hover:bg-surface-raised shadow-sm"
                >
                  <Edit className="h-3.5 w-3.5 text-text-muted" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
