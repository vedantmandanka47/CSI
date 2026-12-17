'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth-context';
import { apiClient, ApiError } from '@/lib/api-client';
import {
  RoleCode,
  PermissionCode,
  TermStatus,
  AcademicTermResponse,
  AcademicTermListResponse,
  RolloverPreviewResponse,
  RolloverExecutionResponse,
  TermSnapshotResponse,
  RolloverHistoryResponse,
} from '@csi/shared';
import {
  Calendar,
  History,
  ArrowRight,
  ArrowLeft,
  ShieldAlert,
  CheckCircle2,
  Users,
  RefreshCw,
  FileText,
  Plus,
  X,
  Award,
  Clock,
  AlertCircle,
  Check,
} from 'lucide-react';
import { CreateTermModal } from '@/components/admin/terms/create-term-modal';
import {
  RolloverWizardModal,
  IncomingAppointmentState,
} from '@/components/admin/terms/rollover-wizard-modal';
import {
  TermSnapshotModal,
  RolloverHistoryModal,
} from '@/components/admin/terms/term-snapshot-and-history-modals';

export default function AdminTermsPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [terms, setTerms] = useState<AcademicTermResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Term Creation State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    code: '',
    startDate: '',
    endDate: '',
  });
  const [createLoading, setCreateLoading] = useState(false);

  // Rollover Wizard State
  const [rolloverWizardOpen, setRolloverWizardOpen] = useState(false);
  const [rolloverStep, setRolloverStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedTargetTermId, setSelectedTargetTermId] = useState<string>('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [rolloverPreview, setRolloverPreview] = useState<RolloverPreviewResponse | null>(null);
  const [confirmationCodeInput, setConfirmationCodeInput] = useState('');
  const [archiveOpenTasks, setArchiveOpenTasks] = useState(true);
  const [transitionGraduating, setTransitionGraduating] = useState(true);
  const [rolloverNotes, setRolloverNotes] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [executeLoading, setExecuteLoading] = useState(false);
  const [executionResult, setExecutionResult] = useState<RolloverExecutionResponse | null>(null);

  // Incoming Board Appointments State for Rollover
  const [incomingAppointments, setIncomingAppointments] = useState<IncomingAppointmentState[]>([]);
  const [newApptUserId, setNewApptUserId] = useState('');
  const [newApptRoleCode, setNewApptRoleCode] = useState<string>(RoleCode.CORE);
  const [newApptCommitteeCode, setNewApptCommitteeCode] = useState('');

  // Snapshot Viewer State
  const [snapshotModalOpen, setSnapshotModalOpen] = useState(false);
  const [viewingSnapshot, setViewingSnapshot] = useState<TermSnapshotResponse | null>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(false);

  // Rollover History State
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [rolloverHistory, setRolloverHistory] = useState<RolloverHistoryResponse['data']>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const isExecutive =
    user &&
    (user.roles.includes(RoleCode.PRESIDENT) ||
      user.roles.includes(RoleCode.VP) ||
      user.roles.includes(RoleCode.ADMIN) ||
      user.permissions.includes(PermissionCode.ROSTER_MANAGE));

  const fetchTerms = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await apiClient.get<AcademicTermListResponse>('/admin/terms');
      setTerms(res.data);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load academic terms.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && isExecutive) {
      void fetchTerms();
    }
  }, [isAuthenticated, isExecutive, fetchTerms]);

  // Handle Term Creation
  const handleCreateTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name || !createForm.code || !createForm.startDate || !createForm.endDate) {
      setErrorMessage('Please fill in all term fields.');
      return;
    }

    setCreateLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await apiClient.post<AcademicTermResponse>('/admin/terms', {
        name: createForm.name.trim(),
        code: createForm.code.trim(),
        startDate: new Date(createForm.startDate).toISOString(),
        endDate: new Date(createForm.endDate).toISOString(),
      });
      setSuccessMessage(`Academic Term ${createForm.code} created successfully.`);
      setCreateModalOpen(false);
      setCreateForm({ name: '', code: '', startDate: '', endDate: '' });
      void fetchTerms();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to create academic term.');
      }
    } finally {
      setCreateLoading(false);
    }
  };

  // Handle Delete Draft Term
  const handleDeleteTerm = async (termId: string, termCode: string) => {
    if (!window.confirm(`Are you sure you want to delete draft term ${termCode}?`)) {
      return;
    }
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await apiClient.delete(`/admin/terms/${termId}`);
      setSuccessMessage(`Term ${termCode} deleted successfully.`);
      void fetchTerms();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to delete term.');
      }
    }
  };

  // Launch Rollover Wizard
  const handleOpenRolloverWizard = () => {
    const draftTerms = terms.filter((t) => t.status === TermStatus.DRAFT || (!t.isCurrent && t.status !== TermStatus.ARCHIVED));
    if (draftTerms.length > 0 && draftTerms[0]) {
      setSelectedTargetTermId(draftTerms[0].id);
    } else {
      setSelectedTargetTermId('');
    }
    setRolloverStep(1);
    setRolloverPreview(null);
    setIncomingAppointments([]);
    setConfirmationCodeInput('');
    setRolloverNotes('');
    setExecutionResult(null);
    setRolloverWizardOpen(true);
  };

  // Add Incoming Appointment to Wizard List
  const handleAddIncomingAppointment = () => {
    if (!newApptUserId.trim()) return;
    const exists = incomingAppointments.some(
      (a) => a.userId === newApptUserId.trim() && a.roleCode === newApptRoleCode && a.committeeCode === newApptCommitteeCode.trim()
    );
    if (exists) {
      setErrorMessage('This incoming appointment is already in the list.');
      return;
    }
    setIncomingAppointments((prev) => [
      ...prev,
      {
        userId: newApptUserId.trim(),
        roleCode: newApptRoleCode,
        committeeCode: newApptCommitteeCode.trim(),
      },
    ]);
    setNewApptUserId('');
  };

  const handleRemoveIncomingAppointment = (index: number) => {
    setIncomingAppointments((prev) => prev.filter((_, i) => i !== index));
  };

  // Fetch Preview
  const handleFetchPreview = async () => {
    if (!selectedTargetTermId) {
      setErrorMessage('Please select a target academic term.');
      return;
    }
    setPreviewLoading(true);
    setErrorMessage(null);
    try {
      const activeTerm = terms.find((t) => t.isCurrent);
      const res = await apiClient.post<RolloverPreviewResponse>('/admin/rollover/preview', {
        fromTermId: activeTerm ? activeTerm.id : undefined,
        toTermId: selectedTargetTermId,
        incomingAppointments: incomingAppointments.map((a) => ({
          userId: a.userId,
          roleCode: a.roleCode as RoleCode,
          committeeCode: a.committeeCode || undefined,
        })),
      });
      setRolloverPreview(res);
      setRolloverStep(2);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to generate rollover preview.');
      }
    } finally {
      setPreviewLoading(false);
    }
  };

  // Execute Rollover
  const handleExecuteRollover = async () => {
    if (!rolloverPreview) return;
    if (confirmationCodeInput !== rolloverPreview.suggestedConfirmationCode) {
      setErrorMessage(`Please type the exact confirmation code: ${rolloverPreview.suggestedConfirmationCode}`);
      return;
    }
    if (!passwordConfirmation) {
      setErrorMessage('Please enter your account password to confirm rollover authorization.');
      return;
    }

    setExecuteLoading(true);
    setErrorMessage(null);
    try {
      const activeTerm = terms.find((t) => t.isCurrent);
      const res = await apiClient.post<RolloverExecutionResponse>('/admin/rollover/execute', {
        fromTermId: activeTerm ? activeTerm.id : undefined,
        toTermId: selectedTargetTermId,
        confirmationCode: confirmationCodeInput,
        password: passwordConfirmation || undefined,
        archiveOpenTasks,
        transitionGraduatingMembers: transitionGraduating,
        notes: rolloverNotes.trim() || undefined,
        incomingAppointments: incomingAppointments.map((a) => ({
          userId: a.userId,
          roleCode: a.roleCode as RoleCode,
          committeeCode: a.committeeCode || undefined,
        })),
      });

      setExecutionResult(res);
      setRolloverStep(4);
      setPasswordConfirmation('');
      setSuccessMessage('Annual term rollover executed successfully!');
      void fetchTerms();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to execute rollover transaction.');
      }
    } finally {
      setExecuteLoading(false);
    }
  };

  // View Historical Snapshot
  const handleViewSnapshot = async (termId: string) => {
    setSnapshotLoading(true);
    setViewingSnapshot(null);
    setSnapshotModalOpen(true);
    setErrorMessage(null);
    try {
      const res = await apiClient.get<TermSnapshotResponse>(`/admin/terms/${termId}/snapshot`);
      setViewingSnapshot(res);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load term snapshot.');
      }
      setSnapshotModalOpen(false);
    } finally {
      setSnapshotLoading(false);
    }
  };

  // View Rollover History
  const handleViewHistory = async () => {
    setHistoryLoading(true);
    setHistoryModalOpen(true);
    setErrorMessage(null);
    try {
      const res = await apiClient.get<RolloverHistoryResponse>('/admin/rollover/history');
      setRolloverHistory(res.data);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load rollover history.');
      }
    } finally {
      setHistoryLoading(false);
    }
  };

  if (authLoading) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-4xl items-center justify-center px-4 py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-text-muted">Loading term administration system...</p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !isExecutive) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
        <div className="rounded-full bg-danger/10 p-4 ring-8 ring-danger/5">
          <ShieldAlert className="h-10 w-10 text-danger" />
        </div>
        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-text">
          Executive Access Required
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Only CSI GCET Branch Executives with roster management authority may manage academic terms, execute annual rollovers, and inspect immutable historical snapshots.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
        >
          Return to Home
        </Link>
      </main>
    );
  }

  const currentTerm = terms.find((t) => t.isCurrent);

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Navigation Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center gap-4 text-xs font-semibold text-text-muted">
        <Link
          href="/admin/members"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Membership Operations</span>
        </Link>
        <span className="text-border">/</span>
        <Link
          href="/admin/drives"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-text"
        >
          <span>Drive Windows</span>
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-pill bg-surface-raised px-3 py-1 text-xs font-semibold text-primary">
            <Calendar className="h-3.5 w-3.5" />
            <span>Governance & Operations</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Annual Term Rollover & Archival
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage academic calendar tenures, seat incoming committee boards, archive historical activities, and capture immutable audit snapshots.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleViewHistory}
            className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-xs font-semibold text-text shadow-sm transition-colors hover:bg-surface-raised"
          >
            <History className="h-4 w-4 text-text-muted" />
            <span>Rollover History</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            <span>Create Academic Term</span>
          </button>
        </div>
      </div>

      {/* Feedback Messages */}
      {errorMessage && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p>{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-danger hover:opacity-75"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-success/20 bg-success/5 p-4 text-sm text-success">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
            <p>{successMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-success hover:opacity-75"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Current Active Term Banner */}
      <div className="mt-8 rounded-lg border border-border bg-surface p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
                <Check className="h-3 w-3" />
                Active Term
              </span>
              {currentTerm && (
                <span className="rounded-pill bg-surface-raised px-2.5 py-0.5 text-xs font-mono font-semibold text-text-muted">
                  {currentTerm.code}
                </span>
              )}
            </div>

            {currentTerm ? (
              <>
                <h2 className="mt-2 text-xl font-bold text-text">{currentTerm.name}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {new Date(currentTerm.startDate).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      —{' '}
                      {new Date(currentTerm.endDate).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    <span>{currentTerm.activeAppointmentsCount ?? 0} Active Appointments</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5" />
                    <span>{currentTerm.eventsCount} Events Conducted</span>
                  </span>
                </div>
              </>
            ) : (
              <div className="mt-2">
                <h2 className="text-xl font-bold text-text">No Active Term Designated</h2>
                <p className="mt-1 text-xs text-text-muted">
                  Create a draft academic term or activate an existing term to establish the current committee tenure.
                </p>
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={handleOpenRolloverWizard}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Initiate Annual Rollover</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Academic Terms Table */}
      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-text">All Academic Terms</h2>
          <span className="text-xs text-text-muted">{terms.length} Total Terms</span>
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
          {loading ? (
            <div className="p-8 text-center text-sm text-text-muted">
              <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <p className="mt-2">Loading academic terms...</p>
            </div>
          ) : terms.length === 0 ? (
            <div className="p-8 text-center text-sm text-text-muted">
              <Calendar className="mx-auto h-8 w-8 text-text-muted opacity-50" />
              <p className="mt-2 font-medium">No academic terms found.</p>
              <p className="mt-1 text-xs">Create your first academic term above to start committee management.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border text-left text-xs">
                <thead className="bg-surface-raised font-semibold text-text">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">Term Name</th>
                    <th scope="col" className="px-6 py-3.5">Code</th>
                    <th scope="col" className="px-6 py-3.5">Duration</th>
                    <th scope="col" className="px-6 py-3.5">Status</th>
                    <th scope="col" className="px-6 py-3.5 text-right">Appointments</th>
                    <th scope="col" className="px-6 py-3.5 text-right">Events</th>
                    <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {terms.map((t) => (
                    <tr key={t.id} className="transition-colors hover:bg-surface-raised/50">
                      <td className="whitespace-nowrap px-6 py-4 font-medium text-text">
                        <div className="flex items-center gap-2">
                          <span>{t.name}</span>
                          {t.isCurrent && (
                            <span className="rounded-pill bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                              CURRENT
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 font-mono font-medium text-text-muted">
                        {t.code}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-text-muted">
                        {new Date(t.startDate).toLocaleDateString()} — {new Date(t.endDate).toLocaleDateString()}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span
                          className={`inline-flex rounded-pill px-2.5 py-0.5 text-[10px] font-semibold ${
                            t.status === TermStatus.ACTIVE
                              ? 'bg-success/10 text-success'
                              : t.status === TermStatus.ARCHIVED
                              ? 'bg-surface-raised text-text-muted'
                              : 'bg-warning/10 text-warning'
                          }`}
                        >
                          {t.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-text-muted">
                        {t.activeAppointmentsCount ?? 0}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-text-muted">
                        {t.eventsCount}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {t.status === TermStatus.ARCHIVED && (
                            <button
                              type="button"
                              onClick={() => handleViewSnapshot(t.id)}
                              className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs font-semibold text-primary hover:bg-surface-raised"
                            >
                              <FileText className="h-3 w-3" />
                              <span>Snapshot</span>
                            </button>
                          )}
                          {t.status === TermStatus.DRAFT && (
                            <button
                              type="button"
                              onClick={() => handleDeleteTerm(t.id, t.code)}
                              className="inline-flex items-center gap-1 rounded border border-danger/20 px-2.5 py-1 text-xs font-semibold text-danger hover:bg-danger/10"
                            >
                              <X className="h-3 w-3" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <CreateTermModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        createForm={createForm}
        setCreateForm={setCreateForm}
        createLoading={createLoading}
        onSubmit={handleCreateTerm}
      />

      <RolloverWizardModal
        isOpen={rolloverWizardOpen}
        onClose={() => setRolloverWizardOpen(false)}
        user={user}
        terms={terms}
        rolloverStep={rolloverStep}
        setRolloverStep={setRolloverStep}
        selectedTargetTermId={selectedTargetTermId}
        setSelectedTargetTermId={setSelectedTargetTermId}
        newApptUserId={newApptUserId}
        setNewApptUserId={setNewApptUserId}
        newApptRoleCode={newApptRoleCode}
        setNewApptRoleCode={setNewApptRoleCode}
        newApptCommitteeCode={newApptCommitteeCode}
        setNewApptCommitteeCode={setNewApptCommitteeCode}
        incomingAppointments={incomingAppointments}
        onAddIncomingAppointment={handleAddIncomingAppointment}
        onRemoveIncomingAppointment={handleRemoveIncomingAppointment}
        previewLoading={previewLoading}
        onFetchPreview={handleFetchPreview}
        rolloverPreview={rolloverPreview}
        archiveOpenTasks={archiveOpenTasks}
        setArchiveOpenTasks={setArchiveOpenTasks}
        transitionGraduating={transitionGraduating}
        setTransitionGraduating={setTransitionGraduating}
        rolloverNotes={rolloverNotes}
        setRolloverNotes={setRolloverNotes}
        confirmationCodeInput={confirmationCodeInput}
        setConfirmationCodeInput={setConfirmationCodeInput}
        passwordConfirmation={passwordConfirmation}
        setPasswordConfirmation={setPasswordConfirmation}
        executeLoading={executeLoading}
        onExecuteRollover={handleExecuteRollover}
        executionResult={executionResult}
        onViewSnapshot={handleViewSnapshot}
      />

      <TermSnapshotModal
        isOpen={snapshotModalOpen}
        onClose={() => setSnapshotModalOpen(false)}
        loading={snapshotLoading}
        snapshot={viewingSnapshot}
      />

      <RolloverHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        loading={historyLoading}
        history={rolloverHistory}
      />
    </main>
  );
}
