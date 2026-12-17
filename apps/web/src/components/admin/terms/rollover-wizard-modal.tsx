'use client';

import React from 'react';
import type {
  CurrentUser,
  AcademicTermResponse,
  RolloverPreviewResponse,
  RolloverExecutionResponse,
} from '@csi/shared';
import { RoleCode, PermissionCode, TermStatus } from '@csi/shared';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Lock,
  FileText,
  Plus,
  X,
} from 'lucide-react';

export interface IncomingAppointmentState {
  userId: string;
  roleCode: string;
  committeeCode: string;
}

interface RolloverWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: CurrentUser | null;
  terms: AcademicTermResponse[];
  rolloverStep: 1 | 2 | 3 | 4;
  setRolloverStep: (step: 1 | 2 | 3 | 4) => void;
  selectedTargetTermId: string;
  setSelectedTargetTermId: (id: string) => void;
  newApptUserId: string;
  setNewApptUserId: (val: string) => void;
  newApptRoleCode: string;
  setNewApptRoleCode: (val: string) => void;
  newApptCommitteeCode: string;
  setNewApptCommitteeCode: (val: string) => void;
  incomingAppointments: IncomingAppointmentState[];
  onAddIncomingAppointment: () => void;
  onRemoveIncomingAppointment: (idx: number) => void;
  previewLoading: boolean;
  onFetchPreview: () => Promise<void>;
  rolloverPreview: RolloverPreviewResponse | null;
  archiveOpenTasks: boolean;
  setArchiveOpenTasks: (val: boolean) => void;
  transitionGraduating: boolean;
  setTransitionGraduating: (val: boolean) => void;
  rolloverNotes: string;
  setRolloverNotes: (val: string) => void;
  confirmationCodeInput: string;
  setConfirmationCodeInput: (val: string) => void;
  passwordConfirmation: string;
  setPasswordConfirmation: (val: string) => void;
  executeLoading: boolean;
  onExecuteRollover: () => Promise<void>;
  executionResult: RolloverExecutionResponse | null;
  onViewSnapshot: (termId: string) => Promise<void>;
}

export function RolloverWizardModal({
  isOpen,
  onClose,
  user,
  terms,
  rolloverStep,
  setRolloverStep,
  selectedTargetTermId,
  setSelectedTargetTermId,
  newApptUserId,
  setNewApptUserId,
  newApptRoleCode,
  setNewApptRoleCode,
  newApptCommitteeCode,
  setNewApptCommitteeCode,
  incomingAppointments,
  onAddIncomingAppointment,
  onRemoveIncomingAppointment,
  previewLoading,
  onFetchPreview,
  rolloverPreview,
  archiveOpenTasks,
  setArchiveOpenTasks,
  transitionGraduating,
  setTransitionGraduating,
  rolloverNotes,
  setRolloverNotes,
  confirmationCodeInput,
  setConfirmationCodeInput,
  passwordConfirmation,
  setPasswordConfirmation,
  executeLoading,
  onExecuteRollover,
  executionResult,
  onViewSnapshot,
}: RolloverWizardModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/40 p-4">
      <div className="w-full max-w-3xl rounded-lg border border-border bg-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <span className="text-xs font-semibold text-primary">Annual Rollover Process</span>
            <h3 className="font-display text-xl font-bold text-text">
              Executive Committee Transition & Archival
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

        <div className="mt-4 flex items-center justify-between border-b border-border pb-4 text-xs font-semibold">
          <span className={rolloverStep === 1 ? 'text-primary' : 'text-text-muted'}>
            1. Select Target Term
          </span>
          <span className="text-border">→</span>
          <span className={rolloverStep === 2 ? 'text-primary' : 'text-text-muted'}>
            2. Transition Preview & Health Check
          </span>
          <span className="text-border">→</span>
          <span className={rolloverStep === 3 ? 'text-primary' : 'text-text-muted'}>
            3. Safety Confirmation
          </span>
          <span className="text-border">→</span>
          <span className={rolloverStep === 4 ? 'text-success' : 'text-text-muted'}>
            4. Execution Summary
          </span>
        </div>

        {rolloverStep === 1 && (
          <div className="mt-6 space-y-6">
            <div>
              <label className="block text-xs font-semibold text-text">
                Choose Target Academic Term (to activate as current)
              </label>
              <select
                value={selectedTargetTermId}
                onChange={(e) => setSelectedTargetTermId(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border px-3 py-2 text-xs text-text shadow-sm focus:border-primary focus:outline-none"
              >
                <option value="">-- Select Incoming Academic Term --</option>
                {terms
                  .filter((t) => !t.isCurrent && t.status !== TermStatus.ARCHIVED)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code}) [{t.status}]
                    </option>
                  ))}
              </select>
            </div>

            <div className="rounded-lg border border-border bg-surface-raised p-4">
              <h4 className="text-xs font-bold text-text">Designate Incoming Board Appointments</h4>
              <p className="mt-1 text-[11px] text-text-muted">
                Specify student users who will be appointed to executive and core committee roles for the incoming term.
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="User ID (UUID)"
                  value={newApptUserId}
                  onChange={(e) => setNewApptUserId(e.target.value)}
                  className="rounded border border-border px-2.5 py-1.5 text-xs text-text focus:outline-none sm:col-span-2"
                />
                <select
                  value={newApptRoleCode}
                  onChange={(e) => setNewApptRoleCode(e.target.value)}
                  className="rounded border border-border px-2.5 py-1.5 text-xs text-text focus:outline-none"
                >
                  <option value={RoleCode.PRESIDENT}>President</option>
                  <option value={RoleCode.VP}>Vice President</option>
                  <option value={RoleCode.CORE}>Core Lead</option>
                  <option value={RoleCode.SUBCORE}>Subcore Executive</option>
                  <option value={RoleCode.COMMITTEE}>Committee Volunteer</option>
                  {user &&
                    (user.roles?.includes(RoleCode.ADMIN) ||
                      user.permissions?.includes(PermissionCode.ROLE_GRANT_ADMIN)) && (
                      <option value={RoleCode.ADMIN}>System Administrator</option>
                    )}
                </select>
                <input
                  type="text"
                  placeholder="Committee Code (e.g. technical)"
                  value={newApptCommitteeCode}
                  onChange={(e) => setNewApptCommitteeCode(e.target.value)}
                  className="rounded border border-border px-2.5 py-1.5 text-xs text-text focus:outline-none"
                />
              </div>

              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={onAddIncomingAppointment}
                  className="inline-flex items-center gap-1 rounded bg-surface px-3 py-1 text-xs font-semibold text-primary border border-border hover:bg-surface-raised"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Appointment</span>
                </button>
              </div>

              {incomingAppointments.length > 0 && (
                <div className="mt-3 space-y-1">
                  <span className="text-[11px] font-semibold text-text-muted">Incoming Appointments Queue:</span>
                  <div className="max-h-28 overflow-y-auto divide-y divide-border rounded border border-border bg-surface text-xs">
                    {incomingAppointments.map((a, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2">
                        <div>
                          <span className="font-mono text-text">{a.userId}</span>
                          <span className="ml-2 font-semibold text-primary">[{a.roleCode}]</span>
                          {a.committeeCode && <span className="ml-1 text-text-muted">({a.committeeCode})</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveIncomingAppointment(idx)}
                          className="text-danger hover:opacity-75"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-border px-4 py-2 text-xs font-semibold text-text hover:bg-surface-raised"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onFetchPreview}
                disabled={!selectedTargetTermId || previewLoading}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                {previewLoading && <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />}
                <span>Generate Transition Preview</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {rolloverStep === 2 && rolloverPreview && (
          <div className="mt-4 max-h-[60vh] space-y-4 overflow-y-auto pr-1">
            <div className="rounded-lg border border-border p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-text">
                  Outgoing Role Appointments ({rolloverPreview.outgoingAppointments.length})
                </h4>
                <span className="text-[11px] text-text-muted">Tenure ends on execution</span>
              </div>
              <div className="mt-2 max-h-32 overflow-y-auto divide-y divide-border rounded border border-border bg-surface text-xs">
                {rolloverPreview.outgoingAppointments.length === 0 ? (
                  <p className="p-3 text-center text-text-muted">No active committee role appointments found.</p>
                ) : (
                  rolloverPreview.outgoingAppointments.map((appt) => (
                    <div key={appt.id} className="flex items-center justify-between p-2">
                      <div>
                        <span className="font-semibold text-text">{appt.userName}</span>
                        <span className="ml-1 text-text-muted">({appt.userEmail})</span>
                      </div>
                      <div>
                        <span className="rounded bg-surface-raised px-2 py-0.5 text-[10px] font-semibold text-primary">
                          {appt.roleName}
                        </span>
                        {appt.committeeName && (
                          <span className="ml-1 text-text-muted text-[10px]">{appt.committeeName}</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-lg border border-border p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-text">
                  Graduating Members ({rolloverPreview.graduatingMembers.length})
                </h4>
                <span className="text-[11px] text-text-muted">Year 4+ students transitioning to alumni</span>
              </div>
              <div className="mt-2 max-h-28 overflow-y-auto divide-y divide-border rounded border border-border bg-surface text-xs">
                {rolloverPreview.graduatingMembers.length === 0 ? (
                  <p className="p-3 text-center text-text-muted">No graduating 4th-year members detected on roster.</p>
                ) : (
                  rolloverPreview.graduatingMembers.map((m) => (
                    <div key={m.id} className="flex items-center justify-between p-2">
                      <span className="font-medium text-text">{m.name}</span>
                      <span className="text-text-muted text-[11px]">{m.branch} (Year {m.year})</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-lg border border-border p-4">
              <h4 className="text-xs font-bold text-text">Operational Workflows Health Check</h4>
              <div className="mt-2 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded bg-surface-raised p-2">
                  <span>Open Committee Tasks:</span>
                  <span className="font-bold text-text">{rolloverPreview.unresolvedWorkflows.openTasks.length}</span>
                </div>
                <div className="flex items-center justify-between rounded bg-surface-raised p-2">
                  <span>In-Progress Pre-Event Checklist Runs:</span>
                  <span className="font-bold text-text">{rolloverPreview.unresolvedWorkflows.openChecklistRuns.length}</span>
                </div>
                <div className="flex items-center justify-between rounded bg-surface-raised p-2">
                  <span>Media Assets Pending Approval:</span>
                  <span className="font-bold text-text">{rolloverPreview.unresolvedWorkflows.pendingAssets.length}</span>
                </div>
              </div>
              {rolloverPreview.warnings.length > 0 && (
                <div className="mt-3 rounded border border-warning/20 bg-warning/5 p-2 text-xs text-warning">
                  {rolloverPreview.warnings.map((w, idx) => (
                    <p key={idx} className="flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4">
              <button
                type="button"
                onClick={() => setRolloverStep(1)}
                className="rounded-md border border-border px-4 py-2 text-xs font-semibold text-text hover:bg-surface-raised"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setRolloverStep(3)}
                disabled={!rolloverPreview.canExecute}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                <span>Proceed to Safety Confirmation</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {rolloverStep === 3 && rolloverPreview && (
          <div className="mt-6 space-y-4">
            <div className="rounded-lg border border-danger/20 bg-danger/5 p-4 text-xs text-danger">
              <div className="flex items-start gap-2">
                <Lock className="h-4 w-4 flex-shrink-0" />
                <div>
                  <p className="font-bold">High-Impact Governance Action</p>
                  <p className="mt-1">
                    Executing this transaction will archive the active academic term ({rolloverPreview.fromTerm?.code || 'None'}), terminate current student committee tenures, seat incoming board appointments, and capture a permanent audit snapshot.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center gap-2 text-text">
                <input
                  type="checkbox"
                  checked={archiveOpenTasks}
                  onChange={(e) => setArchiveOpenTasks(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-0"
                />
                <span>Archive all unresolved open tasks across committees</span>
              </label>

              <label className="flex items-center gap-2 text-text">
                <input
                  type="checkbox"
                  checked={transitionGraduating}
                  onChange={(e) => setTransitionGraduating(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-0"
                />
                <span>Transition verified 4th-year students to Alumni status</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text">Executive Transition Notes (Optional)</label>
              <textarea
                rows={2}
                placeholder="Document justification, handover meeting reference, or board approval notes..."
                value={rolloverNotes}
                onChange={(e) => setRolloverNotes(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border p-2 text-xs text-text shadow-sm focus:border-primary focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-border bg-surface-raised p-4">
              <label className="block text-xs font-bold text-text">
                Type Confirmation Code to Authorize:
              </label>
              <p className="mt-0.5 text-[11px] font-mono text-primary">
                {rolloverPreview.suggestedConfirmationCode}
              </p>
              <input
                type="text"
                required
                placeholder={rolloverPreview.suggestedConfirmationCode}
                value={confirmationCodeInput}
                onChange={(e) => setConfirmationCodeInput(e.target.value)}
                className="mt-2 block w-full rounded-md border border-border px-3 py-2 text-xs font-mono text-text shadow-sm focus:border-danger focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-border bg-surface-raised p-4">
              <label className="block text-xs font-bold text-text">
                Confirm Your Account Password:
              </label>
              <p className="mt-0.5 text-[11px] text-text-muted">
                Re-authentication is required to authorize annual rollover execution.
              </p>
              <input
                type="password"
                required
                placeholder="Enter your account password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                className="mt-2 block w-full rounded-md border border-border px-3 py-2 text-xs text-text shadow-sm focus:border-danger focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-4">
              <button
                type="button"
                onClick={() => setRolloverStep(2)}
                className="rounded-md border border-border px-4 py-2 text-xs font-semibold text-text hover:bg-surface-raised"
              >
                Back
              </button>
              <button
                type="button"
                onClick={onExecuteRollover}
                disabled={
                  confirmationCodeInput !== rolloverPreview.suggestedConfirmationCode ||
                  !passwordConfirmation ||
                  executeLoading
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-danger px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                {executeLoading && <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />}
                <span>Confirm & Execute Rollover</span>
              </button>
            </div>
          </div>
        )}

        {rolloverStep === 4 && executionResult && (
          <div className="mt-6 space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h4 className="font-display text-lg font-bold text-text">
              Rollover Executed Successfully!
            </h4>
            <p className="text-xs text-text-muted">
              The CSI GCET Student Branch is now operating under Academic Term {executionResult.summary.toTermCode}.
            </p>

            <div className="mx-auto grid max-w-lg grid-cols-2 gap-3 text-left text-xs sm:grid-cols-4">
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[10px] text-text-muted">Roles Closed</span>
                <p className="text-lg font-bold text-text">{executionResult.summary.outgoingRolesClosedCount}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[10px] text-text-muted">Alumni Transitioned</span>
                <p className="text-lg font-bold text-text">{executionResult.summary.graduatingMembersCount}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[10px] text-text-muted">Incoming Seated</span>
                <p className="text-lg font-bold text-text">{executionResult.summary.incomingRolesCreatedCount}</p>
              </div>
              <div className="rounded border border-border bg-surface-raised p-3">
                <span className="text-[10px] text-text-muted">Tasks Archived</span>
                <p className="text-lg font-bold text-text">{executionResult.summary.tasksArchivedCount}</p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-4">
              {executionResult.summary.snapshotId && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    void onViewSnapshot(executionResult.summary.fromTermId || '');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-4 py-2 text-xs font-semibold text-primary hover:bg-surface-raised"
                >
                  <FileText className="h-4 w-4" />
                  <span>View Captured Snapshot</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-md bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
