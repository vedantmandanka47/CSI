'use client';

import React from 'react';
import { ALL_AV_CAPABILITIES } from '@csi/shared';

export interface VenueFormState {
  name: string;
  description: string;
  building: string;
  room_number: string;
  capacity: number;
  map_url: string;
  contact: string;
  notes: string;
  av_capabilities: string[];
  is_available: boolean;
  is_active: boolean;
}

export const defaultVenueForm: VenueFormState = {
  name: '',
  description: '',
  building: 'Main Block',
  room_number: '',
  capacity: 100,
  map_url: '',
  contact: '',
  notes: '',
  av_capabilities: ['projector', 'audio_system'],
  is_available: true,
  is_active: true,
};

interface VenueFormModalProps {
  isOpen: boolean;
  editingVenueId: string | null;
  venueForm: VenueFormState;
  setVenueForm: React.Dispatch<React.SetStateAction<VenueFormState>>;
  submittingVenue: boolean;
  modalError: string | null;
  onClose: () => void;
  onSave: (e: React.FormEvent) => Promise<void> | void;
  onToggleAvCapability: (cap: string) => void;
}

export function VenueFormModal({
  isOpen,
  editingVenueId,
  venueForm,
  setVenueForm,
  submittingVenue,
  modalError,
  onClose,
  onSave,
  onToggleAvCapability,
}: VenueFormModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <h3 className="font-display text-lg font-bold text-text">
          {editingVenueId ? 'Edit Venue Details' : 'Register New Campus Venue'}
        </h3>
        <p className="mt-1 text-xs text-text-muted">
          Add facility specifications, seating capacity, and integrated AV capability tags.
        </p>

        {modalError && (
          <div className="mt-4 rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
            {modalError}
          </div>
        )}

        <form onSubmit={onSave} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-text">Venue Name:</label>
              <input
                type="text"
                required
                placeholder="e.g. Auditorium A"
                value={venueForm.name}
                onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
                className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text">Building / Block:</label>
              <input
                type="text"
                required
                placeholder="e.g. Main Block"
                value={venueForm.building}
                onChange={(e) => setVenueForm({ ...venueForm, building: e.target.value })}
                className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-text">Room Number (Optional):</label>
              <input
                type="text"
                placeholder="e.g. AUD-01 or Lab 202"
                value={venueForm.room_number}
                onChange={(e) => setVenueForm({ ...venueForm, room_number: e.target.value })}
                className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text">Maximum Seating Capacity:</label>
              <input
                type="number"
                required
                min={1}
                value={venueForm.capacity}
                onChange={(e) =>
                  setVenueForm({ ...venueForm, capacity: parseInt(e.target.value, 10) || 1 })
                }
                className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text">Description:</label>
            <textarea
              rows={2}
              placeholder="Overview of venue layout, stage, or acoustics..."
              value={venueForm.description}
              onChange={(e) => setVenueForm({ ...venueForm, description: e.target.value })}
              className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text">
              AV & Technical Equipment:
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ALL_AV_CAPABILITIES.map((cap) => {
                const isSelected = venueForm.av_capabilities.includes(cap);
                return (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => onToggleAvCapability(cap)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-surface text-text-muted hover:text-text'
                    }`}
                  >
                    {cap.replace('_', ' ')}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-text">Map Link (URL):</label>
              <input
                type="url"
                placeholder="https://maps.google.com/..."
                value={venueForm.map_url}
                onChange={(e) => setVenueForm({ ...venueForm, map_url: e.target.value })}
                className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text">Contact / Caretaker:</label>
              <input
                type="text"
                placeholder="e.g. Prof. Shah (Ext 304)"
                value={venueForm.contact}
                onChange={(e) => setVenueForm({ ...venueForm, contact: e.target.value })}
                className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text">Administrative Notes:</label>
            <input
              type="text"
              placeholder="e.g. Key available in Electrical Dept staffroom"
              value={venueForm.notes}
              onChange={(e) => setVenueForm({ ...venueForm, notes: e.target.value })}
              className="mt-1 w-full rounded-md border border-border bg-surface p-2 text-xs text-text focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-text">
              <input
                type="checkbox"
                checked={venueForm.is_available}
                onChange={(e) => setVenueForm({ ...venueForm, is_available: e.target.checked })}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <span>Operational (Available)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-text">
              <input
                type="checkbox"
                checked={venueForm.is_active}
                onChange={(e) => setVenueForm({ ...venueForm, is_active: e.target.checked })}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <span>Active in Registry</span>
            </label>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-border bg-surface px-4 py-2 text-xs font-semibold text-text hover:bg-surface-raised"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingVenue || !venueForm.name.trim() || !venueForm.building.trim()}
              className="rounded-md bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submittingVenue ? 'Saving...' : editingVenueId ? 'Update Venue' : 'Create Venue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
