'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/components/auth-context';
import { ButtonLink } from '@/components/ui/button';
import { CardSkeletons, EmptyState, RetryPanel } from '@/components/ui/feedback';
import { SectionHeader } from '@/components/ui/section-header';
import { ApiError } from '@/lib/api-client';

type Props<T> = {
  title: string;
  dashboard?: boolean;
  load: (signal: AbortSignal) => Promise<T>;
  children: (data: T, reload: () => void) => ReactNode;
};

export function MemberPage<T>(props: Props<T>) {
  const { user, isLoading } = useAuth();
  return (
    <div className="member-canvas mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      <SectionHeader
        as="h1"
        monoLabel="Member area"
        title={props.title}
        actionHref={props.dashboard ? '/passport' : '/dashboard'}
        actionLabel={props.dashboard ? 'Activity passport' : 'Dashboard'}
      />
      {isLoading ? (
        <CardSkeletons label="Checking session" count={1} />
      ) : user ? (
        <MemberContent key={user.id} {...props} />
      ) : (
        <EmptyState title="Sign in to see your records">
          <ButtonLink href="/login">Sign in</ButtonLink>
        </EmptyState>
      )}
    </div>
  );
}

function MemberContent<T>({ load, children, title, dashboard }: Props<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ data: T } | { error: string }>();
  function reload() {
    setState(undefined);
    setAttempt((n) => n + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({
            error:
              error instanceof ApiError
                ? error.message
                : 'Unable to load your records. Check your connection.',
          });
      });
    return () => controller.abort();
  }, [load, attempt]);
  if (!state) return <CardSkeletons label={'Loading ' + title} count={2} />;
  if ('error' in state) return <RetryPanel message={state.error} onRetry={reload} />;
  const content = children(state.data, reload);
  return dashboard ? <div className="dashboard-ready space-y-5">{content}</div> : content;
}

export function MemberStats({ values }: { values: Record<string, string | number> }) {
  return (
    <dl className="member-metrics grid grid-cols-2 gap-2 sm:grid-cols-4">
      {Object.entries(values).map(([label, value]) => (
        <div
          key={label}
          className="min-w-0 rounded-xl bg-surface-raised p-4 sm:p-5 [overflow-wrap:anywhere]"
        >
          <dt className="text-sm text-text-muted">{label}</dt>
          <dd className="mt-2 font-display text-3xl font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
