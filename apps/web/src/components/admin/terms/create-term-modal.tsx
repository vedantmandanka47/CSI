'use client';

import React from 'react';
import { X } from 'lucide-react';

export interface CreateTermFormState {
  name: string;
  code: string;
  startDate: string;
  endDate: string;
}

interface CreateTermModalProps {
  isOpen: boolean;
  onClose: () => void;
  createForm: CreateTermFormState;
  setCreateForm: React.Dispatch<React.SetStateAction<CreateTermFormState>>;
  createLoading: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

export function CreateTermModal({
  isOpen,
  onClose,
  createForm,
  setCreateForm,
  createLoading,
  onSubmit,
}: CreateTermModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="font-display text-lg font-bold text-text">Create Academic Term</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-text-muted hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text">Term Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Academic Year 2027–2028"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              className="mt-1 block w-full rounded-md border border-border px-3 py-2 text-xs text-text shadow-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text">Term Code (Unique Identifier)</label>
            <input
              type="text"
              required
              placeholder="e.g. 2027-2028"
              value={createForm.code}
              onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
              className="mt-1 block w-full rounded-md border border-border px-3 py-2 text-xs font-mono text-text shadow-sm focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text">Start Date</label>
              <input
                type="date"
                required
                value={createForm.startDate}
                onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                className="mt-1 block w-full rounded-md border border-border px-3 py-2 text-xs text-text shadow-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text">End Date</label>
              <input
                type="date"
                required
                value={createForm.endDate}
                onChange={(e) => setCreateForm({ ...createForm, endDate: e.target.value })}
                className="mt-1 block w-full rounded-md border border-border px-3 py-2 text-xs text-text shadow-sm focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-border px-4 py-2 text-xs font-semibold text-text hover:bg-surface-raised"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createLoading}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {createLoading && <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />}
              <span>Save Term</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
