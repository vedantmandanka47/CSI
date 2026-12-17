'use client';

import React from 'react';
import type { TermSnapshotResponse, RolloverHistoryResponse } from '@csi/shared';
import { History, X } from 'lucide-react';

interface TermSnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  loading: boolean;
  snapshot: TermSnapshotResponse | null;
}

export function TermSnapshotModal({
  isOpen,
  onClose,
  loading,
  snapshot,
}: TermSnapshotModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4">
      <div className="w-full max-w-4xl rounded-lg border border-border bg-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <span className="rounded bg-surface-raised px-2 py-0.5 text-[10px] font-semibold text-text-muted">
              IMMUTABLE HISTORICAL ARCHIVE
            </span>
            <h3 className="mt-1 font-display text-xl font-bold text-text">
              {snapshot ? `Term Snapshot: ${snapshot.termName} (${snapshot.termCode})` : 'Loading Snapshot...'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-muted hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-text-muted">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="mt-3">Retrieving immutable term snapshot...</p>
          </div>
        ) : snapshot ? (
          <div className="mt-6 max-h-[70vh] space-y-6 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[11px] text-text-muted">Events Held</span>
                <p className="text-xl font-bold text-text">{snapshot.metrics.totalEvents}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[11px] text-text-muted">Total Verified Attendance</span>
                <p className="text-xl font-bold text-text">{snapshot.metrics.totalAttendance}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[11px] text-text-muted">Certificates Issued</span>
                <p className="text-xl font-bold text-text">{snapshot.metrics.totalCertificatesIssued}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[11px] text-text-muted">Passports Generated</span>
                <p className="text-xl font-bold text-text">{snapshot.metrics.totalPassportsGenerated}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[11px] text-text-muted">Tasks Completed</span>
                <p className="text-xl font-bold text-text">{snapshot.metrics.totalTasksCompleted}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[11px] text-text-muted">Tasks Archived</span>
                <p className="text-xl font-bold text-text">{snapshot.metrics.totalTasksArchived}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[11px] text-text-muted">Checklists Signed Off</span>
                <p className="text-xl font-bold text-text">{snapshot.metrics.totalChecklistsSignedOff}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[11px] text-text-muted">Assets Approved</span>
                <p className="text-xl font-bold text-text">{snapshot.metrics.totalAssetsApproved}</p>
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-text">
                Historical Roster Snapshot ({snapshot.rosterSnapshot.length} Appointments Recorded)
              </h4>
              <div className="mt-3 overflow-hidden rounded-lg border border-border">
                <div className="max-h-60 overflow-y-auto">
                  <table className="min-w-full divide-y divide-border text-left text-xs">
                    <thead className="sticky top-0 bg-surface-raised font-semibold text-text">
                      <tr>
                        <th scope="col" className="px-4 py-2">Member</th>
                        <th scope="col" className="px-4 py-2">Role</th>
                        <th scope="col" className="px-4 py-2">Committee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-surface">
                      {snapshot.rosterSnapshot.map((r, idx) => (
                        <tr key={idx} className="hover:bg-surface-raised/40">
                          <td className="whitespace-nowrap px-4 py-2">
                            <span className="font-medium text-text">{r.memberName}</span>
                            <span className="ml-1 text-[11px] text-text-muted">({r.memberEmail})</span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2">
                            <span className="rounded bg-surface-raised px-2 py-0.5 text-[10px] font-semibold text-primary">
                              {r.roleName}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-text-muted">
                            {r.committeeName || 'Branch-Wide'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-text-muted">
              <span>Captured on {new Date(snapshot.capturedAt).toLocaleString()}</span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-border px-4 py-1.5 font-semibold text-text hover:bg-surface-raised"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

interface RolloverHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  loading: boolean;
  history: RolloverHistoryResponse['data'];
}

export function RolloverHistoryModal({
  isOpen,
  onClose,
  loading,
  history,
}: RolloverHistoryModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4">
      <div className="w-full max-w-4xl rounded-lg border border-border bg-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <span className="text-xs font-semibold text-primary">Audit Trail</span>
            <h3 className="font-display text-xl font-bold text-text">Annual Rollover Execution History</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-muted hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-text-muted">
            <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="mt-2">Loading rollover history...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-sm text-text-muted">
            <History className="mx-auto h-8 w-8 text-text-muted opacity-50" />
            <p className="mt-2 font-medium">No annual rollover executions recorded yet.</p>
          </div>
        ) : (
          <div className="mt-4 max-h-96 overflow-y-auto">
            <table className="min-w-full divide-y divide-border text-left text-xs">
              <thead className="sticky top-0 bg-surface-raised font-semibold text-text">
                <tr>
                  <th scope="col" className="px-4 py-2.5">Date</th>
                  <th scope="col" className="px-4 py-2.5">Transition</th>
                  <th scope="col" className="px-4 py-2.5">Status</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Closed</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Seated</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Archived Tasks</th>
                  <th scope="col" className="px-4 py-2.5">Executed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-surface-raised/40">
                    <td className="whitespace-nowrap px-4 py-3 text-text-muted">
                      {new Date(h.executedAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-text">
                      {h.fromTermCode || 'Initial'} → {h.toTermCode}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-pill bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                        {h.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-text-muted">
                      {(h.summary as Record<string, number>)?.outgoingRolesClosedCount ?? 0}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-text-muted">
                      {(h.summary as Record<string, number>)?.incomingRolesCreatedCount ?? 0}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-text-muted">
                      {(h.summary as Record<string, number>)?.tasksArchivedCount ?? 0}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-text-muted">
                      {h.executedByName || h.executedById}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex justify-end border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-border px-4 py-1.5 text-xs font-semibold text-text hover:bg-surface-raised"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
