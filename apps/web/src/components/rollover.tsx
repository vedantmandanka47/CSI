'use client';
import { useRef, useState } from 'react';
import {
  RoleCode,
  IncomingAppointmentInputSchema,
  type IncomingAppointmentInput,
  type AcademicTermResponse,
  type RolloverPreviewResponse,
  type RolloverExecutionResponse,
} from '@csi/shared';
import { apiClient } from '@/lib/api-client';
import { YearSummary, type Annual } from './handover';
import { useAction, useRecords } from '@/components/operations';
import { Button, ButtonLink } from '@/components/ui/button';
import { Dialog, useReviewDialog } from '@/components/ui/dialog';
import { Notice } from '@/components/ui/feedback';
import { Input, Select, Textarea } from '@/components/ui/field';

export function Rollover({
  current,
  drafts,
  close,
  completed,
  snapshot,
}: {
  current?: AcademicTermResponse;
  drafts: AcademicTermResponse[];
  close: () => void;
  completed: () => void;
  snapshot: (id: string) => void;
}) {
  const view = useReviewDialog(close);
  const [target, setTarget] = useState(drafts[0]?.id || '');
  const [incoming, setIncoming] = useState<IncomingAppointmentInput[]>([]);
  const [archive, setArchive] = useState(true);
  const [graduate, setGraduate] = useState(true);
  const [preview, setPreview] = useState<RolloverPreviewResponse>();
  const year = useRecords<Annual>(preview?.fromTerm?.id ? '/admin/handover' : '');
  const [confirming, setConfirming] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [summary, setSummary] = useState<RolloverExecutionResponse['summary']>();
  const { busy, run, feedback } = useAction();
  const request = {
    fromTermId: current?.id,
    toTermId: target,
    incomingAppointments: incoming,
    archiveOpenTasks: archive,
    transitionGraduatingMembers: graduate,
  };
  const canExecute =
    preview?.canExecute &&
    !!preview.suggestedConfirmationCode &&
    preview.suggestedConfirmationCode === confirmation;
  const appointmentForm = useRef<HTMLFormElement>(null);
  const [appointmentError, setAppointmentError] = useState('');
  return (
    <Dialog
      label="Annual rollover"
      busy={busy || view.closing}
      onDismiss={view.dismiss}
      className={'max-w-3xl space-y-5 break-words ' + view.animation}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">
          {summary
            ? 'Rollover complete'
            : confirming
              ? 'Confirm rollover'
              : preview
                ? 'Review rollover'
                : 'Plan rollover'}
        </h2>
        <Button disabled={busy} variant="secondary" onClick={view.dismiss}>
          Close
        </Button>
      </div>
      {summary ? (
        <div className="space-y-4">
          <Notice>Current term · {summary.toTermCode}</Notice>
          <p>
            {summary.outgoingRolesClosedCount} roles closed · {summary.incomingRolesCreatedCount}{' '}
            roles created · {summary.graduatingMembersCount} graduating members ·{' '}
            {summary.tasksArchivedCount} tasks archived
          </p>
          {summary.snapshotId && summary.fromTermId && (
            <Button onClick={() => snapshot(summary.fromTermId!)}>View snapshot</Button>
          )}
        </div>
      ) : (
        <fieldset disabled={busy || view.closing} className="min-w-0 space-y-5">
          {!preview ? (
            <>
              <Select
                label="Incoming term"
                id="target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                {drafts.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.code})
                  </option>
                ))}
              </Select>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={archive}
                  onChange={(e) => setArchive(e.target.checked)}
                />
                Archive open tasks
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={graduate}
                  onChange={(e) => setGraduate(e.target.checked)}
                />
                Transition graduating members
              </label>
              <form
                ref={appointmentForm}
                className="space-y-4 rounded-md border border-border p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  const parsed = IncomingAppointmentInputSchema.safeParse({
                    userId: String(form.get('userId')).trim(),
                    roleCode: form.get('role'),
                    committeeCode: String(form.get('committee')).trim() || undefined,
                  });
                  if (!parsed.success) {
                    setAppointmentError('Enter a valid user UUID.');
                    return;
                  }
                  const item = parsed.data;
                  if (
                    incoming.some(
                      (a) =>
                        a.userId === item.userId &&
                        a.roleCode === item.roleCode &&
                        a.committeeCode === item.committeeCode,
                    )
                  ) {
                    setAppointmentError('Appointment already added.');
                    return;
                  }
                  setAppointmentError('');
                  setIncoming([...incoming, item]);
                  e.currentTarget.reset();
                }}
              >
                <h3 className="font-semibold">Incoming appointments (optional)</h3>
                <Input name="userId" id="appointee" label="User UUID" required />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select id="role" name="role" label="Role" defaultValue={RoleCode.CORE}>
                    {[RoleCode.VP, RoleCode.CORE, RoleCode.SUBCORE, RoleCode.COMMITTEE].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </Select>
                  <Input id="committee" name="committee" label="Committee code" optional />
                </div>
                {appointmentError && <Notice error>{appointmentError}</Notice>}
                <Button type="submit" variant="secondary">
                  Add appointment
                </Button>
              </form>
              {incoming.map((item, i) => (
                <div key={i} className="flex flex-wrap items-center gap-3">
                  <span className="min-w-0">
                    {item.userId} · {item.roleCode} {item.committeeCode}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setIncoming(incoming.filter((_, n) => n !== i))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                disabled={!target}
                isLoading={busy}
                onClick={() =>
                  void run(async () => {
                    const pending = new FormData(appointmentForm.current!);
                    if (pending.get('userId') || pending.get('committee')) {
                      setAppointmentError(
                        'Add the appointment or clear its fields before previewing.',
                      );
                      appointmentForm.current?.querySelector('input')?.focus();
                      return;
                    }
                    setAppointmentError('');
                    const response = await apiClient.post<RolloverPreviewResponse>(
                      '/admin/rollover/preview',
                      request,
                    );
                    setPreview(response);
                    setConfirmation('');
                  })
                }
              >
                Preview rollover
              </Button>
            </>
          ) : (
            <>
              <p className="font-semibold">
                {preview.fromTerm?.name || 'Initial activation'} → {preview.toTerm.name}
              </p>
              <p>
                {archive ? 'Archive' : 'Keep'} open tasks ·{' '}
                {graduate ? 'Transition graduating members' : 'Keep graduating members active'}
              </p>
              {!confirming ? (
                <>
                  <Review preview={preview} />
                  {preview.fromTerm && (
                    <>
                      {year.feedback}
                      {year.data && <YearSummary data={year.data} />}
                      <p>
                        <ButtonLink
                          variant="secondary"
                          href="/admin/handover"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Review events and download files
                        </ButtonLink>
                      </p>
                      <p>After saving changes, edit the plan and preview again.</p>
                    </>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <Button variant="secondary" onClick={() => setPreview(undefined)}>
                      Edit plan
                    </Button>
                    <Button
                      disabled={
                        !preview.canExecute ||
                        Boolean(
                          preview.fromTerm &&
                            (!year.data ||
                              year.data.termId !== preview.fromTerm.id ||
                              year.data.report.pending),
                        )
                      }
                      onClick={() => setConfirming(true)}
                    >
                      Continue to confirmation
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    This changes the active term and closes outgoing appointments. The previous term
                    will be archived. Check the incoming appointments before proceeding.
                  </p>
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!canExecute || busy) return;
                      const form = new FormData(e.currentTarget);
                      const notes = form.get('notes');
                      void run(async () => {
                        const response = await apiClient.post<RolloverExecutionResponse>(
                          '/admin/rollover/execute',
                          {
                            ...request,
                            fromTermId: preview.fromTerm?.id,
                            handover: preview.fromTerm
                              ? {
                                  digest: year.data?.digest,
                                  archived: form.has('archived'),
                                  successor:
                                    form.get('successor') === 'keep' ? null : form.get('successor'),
                                }
                              : undefined,
                            confirmationCode: confirmation,
                            password: form.get('password'),
                            notes: notes || undefined,
                          },
                        );
                        if (!response.success)
                          throw new Error(
                            'Rollover was not confirmed. Check the history before retrying.',
                          );
                        if (form.has('successor') && form.get('successor') !== 'keep') {
                          window.location.replace('/login');
                          return;
                        }
                        setSummary(response.summary);
                        completed();
                      });
                    }}
                  >
                    {preview.fromTerm && year.data && (
                      <>
                        <YearSummary data={year.data} />
                        <Select
                          id="successor"
                          name="successor"
                          label="Presidency"
                          required
                          defaultValue=""
                        >
                          <option value="">Choose the transition</option>
                          <option value="keep">Retain current presidency (term only)</option>
                          {year.data.people.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} · {p.email}
                            </option>
                          ))}
                        </Select>
                        <p>
                          A new President takes office immediately through the next term end.
                          Outgoing officers become Mentors and must sign in again.
                        </p>
                        <label className="flex items-start gap-2">
                          <input type="checkbox" name="archived" required />I archived required
                          records in the official CSI Drive and authorize permanent deletion of
                          shared files, task comments and imported rosters for events marked for
                          cleanup.
                        </label>
                      </>
                    )}
                    <Textarea
                      id="notes"
                      name="notes"
                      label="Transition notes"
                      optional
                      maxLength={1000}
                    />
                    <Input
                      id="rollover-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      label="Current password"
                      hint="An incorrect password returns you to sign in. You will need to review the plan again."
                      required
                    />
                    <Input
                      id="confirm"
                      label="Confirmation code"
                      autoComplete="off"
                      required
                      hint={'Type ' + preview.suggestedConfirmationCode + ' exactly.'}
                      value={confirmation}
                      onChange={(e) => setConfirmation(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setConfirming(false);
                          setConfirmation('');
                        }}
                      >
                        Back to review
                      </Button>
                      <Button type="submit" isLoading={busy} disabled={!canExecute}>
                        Execute rollover
                      </Button>
                    </div>
                  </form>
                </>
              )}
            </>
          )}
          {feedback}
        </fieldset>
      )}
    </Dialog>
  );
}
function Review({ preview: p }: { preview: RolloverPreviewResponse }) {
  const work = p.unresolvedWorkflows;
  return (
    <>
      {p.blockingReasons.map((reason, i) => (
        <Notice key={i} error>
          {reason}
        </Notice>
      ))}
      {p.warnings.map((warning, i) => (
        <p key={i} className="font-semibold text-warning">
          {warning}
        </p>
      ))}
      <h3 className="font-semibold">Outgoing appointments ({p.outgoingAppointments.length})</h3>
      {p.outgoingAppointments.map((a) => (
        <p key={a.id}>
          {a.userName} · {a.roleName} {a.committeeName}
        </p>
      ))}
      <h3 className="font-semibold">
        Incoming appointments ({p.incomingAppointmentsValidation.length})
      </h3>
      {p.incomingAppointmentsValidation.map((a, i) => (
        <p key={i}>
          {a.userName || a.userId} · {a.roleCode} {a.committeeCode} ·{' '}
          {a.isValid ? 'Valid' : a.error || 'Invalid'}
        </p>
      ))}
      <h3 className="font-semibold">Graduating members ({p.graduatingMembers.length})</h3>
      {p.graduatingMembers.map((m) => (
        <p key={m.id}>
          {m.name} · {m.email} {m.branch}
        </p>
      ))}
      <p>
        {work.openTasks.length} open tasks · {work.openChecklistRuns.length} open checklist runs ·{' '}
        {work.pendingAssets.length} pending assets
      </p>
    </>
  );
}
