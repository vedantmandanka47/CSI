'use client';
import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { RoleCode, type PermissionCode } from '@csi/shared';
import { useAuth } from '@/components/auth-context';
import { apiClient, ApiError } from '@/lib/api-client';
import { Button, ButtonLink } from '@/components/ui/button';
import { CardSkeletons, Notice, RetryPanel, Progress, Snackbar } from '@/components/ui/feedback';
import { SectionHeader } from '@/components/ui/section-header';
import { Dialog } from '@/components/ui/dialog';

export function OperationsPage({
  title,
  permission,
  adminOnly,
  children,
  workspace = false,
  memberFeedback = false,
}: {
  title: string;
  permission?: PermissionCode;
  adminOnly?: boolean;
  children: ReactNode;
  workspace?: boolean;
  memberFeedback?: boolean;
}) {
  const { user, isLoading } = useAuth();
  const restricted =
    (permission && !user?.permissions.includes(permission)) ||
    (adminOnly && !user?.roles.includes(RoleCode.PRESIDENT));
  return (
    <div
      className={
        (memberFeedback ? 'member-feedback public-feedback ' : '') +
        'operations-canvas mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8'
      }
    >
      <SectionHeader
        as="h1"
        monoLabel={memberFeedback ? undefined : workspace ? 'Committee' : 'Administration'}
        title={title}
        actionHref={workspace && title !== 'Workspaces' ? '/workspaces' : '/dashboard'}
        actionLabel={workspace && title !== 'Workspaces' ? 'All workspaces' : 'Dashboard'}
      />
      {isLoading ? (
        <CardSkeletons label="Checking access" count={1} />
      ) : !user ? (
        <ButtonLink href="/login">Sign in to continue</ButtonLink>
      ) : restricted ? (
        <Notice error>You do not have access to this page.</Notice>
      ) : (
        <div key={user.id} className="min-w-0 space-y-5">
          {children}
        </div>
      )}
    </div>
  );
}

export function useRecords<T>(path: string, delay = 0) {
  const [record, setRecord] = useState<{ path: string; data?: T; error?: ApiError }>();
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);
  const reload = useCallback(() => {
    setRecord(undefined);
    setRevision((n) => n + 1);
  }, []);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => {
      apiClient
        .get<T>(path, { signal, cache: 'no-store' })
        .then((data) => {
          if (!signal.aborted) setRecord({ path, data });
        })
        .catch((err) => {
          if (!signal.aborted)
            setRecord({
              path,
              error:
                err instanceof ApiError
                  ? err
                  : new ApiError(
                      0,
                      'UNAVAILABLE',
                      'Unable to load records. Check your connection.',
                    ),
            });
        });
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, delay, revision]);
  const result = record?.path === path ? record : undefined;
  const feedback = !path ? null : result?.error ? (
    <RetryPanel message={result.error.message} onRetry={reload} />
  ) : !result ? (
    <Progress label="Loading…" />
  ) : null;
  return { data: result?.data, error: result?.error, feedback, reload, refresh };
}

export function useAction() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const run = async (action: () => Promise<unknown>, message = '') => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
      setSuccess(message);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save changes. Please retry.');
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return {
    busy,
    run,
    clear: () => {
      setError('');
      setSuccess('');
    },
    feedback: error ? (
      <Notice error>{error}</Notice>
    ) : success ? (
      <Snackbar>{success}</Snackbar>
    ) : null,
  };
}

export function ActionDialog({
  title,
  confirm,
  motion = false,
  onDismiss,
  onSubmit,
  children,
}: {
  title: string;
  confirm: string;
  motion?: boolean;
  onDismiss: () => void;
  onSubmit: (form: FormData) => Promise<unknown>;
  children: ReactNode;
}) {
  const { busy, run, feedback } = useAction();
  const formRef = useRef<HTMLFormElement>(null);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(onDismiss, 180);
    return () => window.clearTimeout(timer);
  }, [closing, onDismiss]);
  function dismiss() {
    if (
      motion &&
      formRef.current?.closest('[data-input="pointer"]') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      setClosing(true);
    else onDismiss();
  }
  return (
    <Dialog
      label={title}
      onDismiss={dismiss}
      busy={busy || closing}
      className={'max-w-lg ' + (motion ? (closing ? 'workspace-close' : 'workspace-open') : '')}
    >
      <form
        ref={formRef}
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          if (!closing && (await run(() => onSubmit(form)))) dismiss();
        }}
      >
        <h2 className="break-words font-display text-xl font-bold">{title}</h2>
        <fieldset disabled={busy || closing} className="min-w-0 space-y-4 break-words">
          {children}
        </fieldset>
        {feedback}
        <div className="flex flex-wrap justify-end gap-3">
          <Button disabled={busy || closing} variant="secondary" onClick={dismiss}>
            Cancel
          </Button>
          <Button type="submit" disabled={closing} isLoading={busy} loadingText="Saving…">
            {confirm}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
