'use client';

import React from 'react';
import type { ChecklistResponse, ChecklistRunResponse } from '@csi/shared';
import { Plus } from 'lucide-react';

interface WorkspaceChecklistsTabProps {
  checklists: ChecklistResponse[];
  checklistRuns: ChecklistRunResponse[];
  isLeadOrExecutive: boolean;
  showNewChecklistForm: boolean;
  setShowNewChecklistForm: (val: boolean) => void;
  chkTitle: string;
  setChkTitle: (val: string) => void;
  chkItemsInput: string;
  setChkItemsInput: (val: string) => void;
  activeRunSignOffId: string | null;
  setActiveRunSignOffId: (id: string | null) => void;
  signOffNotes: string;
  setSignOffNotes: (val: string) => void;
  onCreateChecklist: (e: React.FormEvent) => Promise<void>;
  onStartRun: (checklistId: string) => Promise<void>;
  onToggleItem: (checklistId: string, itemId: string, currentVal: boolean) => Promise<void>;
  onSignOffRun: (runId: string) => Promise<void>;
}

export function WorkspaceChecklistsTab({
  checklists,
  checklistRuns,
  isLeadOrExecutive,
  showNewChecklistForm,
  setShowNewChecklistForm,
  chkTitle,
  setChkTitle,
  chkItemsInput,
  setChkItemsInput,
  activeRunSignOffId,
  setActiveRunSignOffId,
  signOffNotes,
  setSignOffNotes,
  onCreateChecklist,
  onStartRun,
  onToggleItem,
  onSignOffRun,
}: WorkspaceChecklistsTabProps) {
  return (
    <div className="mt-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-text">Operational Checklists & Protocols</h2>
          <p className="text-xs text-text-muted">Standard pre-event checklists and verifiable run sign-offs</p>
        </div>
        <button
          onClick={() => setShowNewChecklistForm(!showNewChecklistForm)}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          New Checklist
        </button>
      </div>

      {showNewChecklistForm && (
        <form onSubmit={onCreateChecklist} className="rounded-lg border border-border bg-surface p-6 shadow-sm space-y-4">
          <h3 className="font-display text-md font-bold text-text">Create Operational Protocol</h3>
          <div>
            <label className="block text-xs font-semibold text-text mb-1">Checklist Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Auditorium Audio/Visual Setup"
              value={chkTitle}
              onChange={(e) => setChkTitle(e.target.value)}
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text mb-1">Items (One per line)</label>
            <textarea
              rows={4}
              placeholder="Verify HDMI connection to projector&#10;Test stage wireless mics&#10;Confirm lighting presets"
              value={chkItemsInput}
              onChange={(e) => setChkItemsInput(e.target.value)}
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none focus:border-primary font-mono"
            />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Create Checklist
            </button>
            <button
              type="button"
              onClick={() => setShowNewChecklistForm(false)}
              className="rounded-md border border-border bg-surface px-4 py-2 text-xs font-medium text-text hover:bg-surface-raised"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-6">
        {checklists.map((chk) => {
          const progressPct = chk.totalItems > 0 ? Math.round((chk.completedItems / chk.totalItems) * 100) : 0;
          return (
            <div key={chk.id} className="rounded-lg border border-border bg-surface p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-md font-bold text-text">{chk.title}</h3>
                    {chk.isTemplate && (
                      <span className="rounded-pill bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary uppercase">
                        Protocol Template
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    Progress: {chk.completedItems} of {chk.totalItems} items completed ({progressPct}%)
                  </p>
                </div>

                <button
                  onClick={() => void onStartRun(chk.id)}
                  className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-raised"
                >
                  Start Pre-Event Run
                </button>
              </div>

              <div className="w-full bg-surface-raised h-2 rounded-pill overflow-hidden">
                <div className="bg-primary h-full transition-all duration-300" style={{ width: `${progressPct}%` }} />
              </div>

              <div className="space-y-2 pt-2">
                {chk.items.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => void onToggleItem(chk.id, item.id, item.isCompleted)}
                    className="flex items-center gap-3 p-2.5 rounded-md border border-border bg-canvas cursor-pointer hover:bg-surface-raised transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={item.isCompleted}
                      onChange={() => {}}
                      className="h-4 w-4 rounded border-border text-primary"
                    />
                    <span className={`text-xs ${item.isCompleted ? 'line-through text-text-muted' : 'text-text font-medium'}`}>
                      {item.title}
                    </span>
                    {item.completedBy && (
                      <span className="ml-auto text-[10px] text-text-muted">
                        Done by {item.completedBy.fullName}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {checklists.length === 0 && (
          <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-text-muted">
            No checklists registered yet. Click &quot;New Checklist&quot; to define an operational protocol.
          </div>
        )}
      </div>

      <div className="pt-6 border-t border-border">
        <h3 className="font-display text-md font-bold text-text mb-4">Pre-Event Runs & Sign-Offs</h3>
        <div className="space-y-3">
          {checklistRuns.map((run) => (
            <div key={run.id} className="rounded-lg border border-border bg-surface p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-text">{run.checklistTitle}</span>
                  <span className={`rounded-pill px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                    run.status === 'signed_off'
                      ? 'bg-success/10 text-success'
                      : 'bg-primary/10 text-primary'
                  }`}>
                    {run.status === 'signed_off' ? 'Signed Off' : 'In Progress'}
                  </span>
                </div>
                {run.signOffNotes && (
                  <p className="text-xs text-text-muted italic">&quot;{run.signOffNotes}&quot;</p>
                )}
                <span className="text-[11px] text-text-muted block">
                  Started by {run.createdBy?.fullName} on {new Date(run.createdAt).toLocaleDateString()}
                </span>
              </div>

              {run.status !== 'signed_off' && isLeadOrExecutive && (
                <div>
                  {activeRunSignOffId === run.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Sign-off notes"
                        value={signOffNotes}
                        onChange={(e) => setSignOffNotes(e.target.value)}
                        className="rounded-md border border-border bg-canvas px-2.5 py-1 text-xs text-text outline-none"
                      />
                      <button
                        onClick={() => void onSignOffRun(run.id)}
                        className="rounded-md bg-success px-3 py-1 text-xs font-semibold text-white hover:opacity-90"
                      >
                        Sign Off
                      </button>
                      <button
                        onClick={() => setActiveRunSignOffId(null)}
                        className="rounded-md border border-border px-2 py-1 text-xs text-text-muted"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setActiveRunSignOffId(run.id)}
                      className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                    >
                      Sign Off Run
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {checklistRuns.length === 0 && (
            <p className="text-xs text-text-muted">No runs launched yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
