import { MotionPanel } from './motion-presence';
import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Inbox } from 'lucide-react';
import { Button } from './button';
import { Card } from './card';

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const Icon = error ? AlertCircle : CheckCircle2;
  return (
    <div
      data-outcome={error ? "error" : "success"}
      role={error ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg border p-4 text-md-body-md font-medium ${
        error
          ? 'border-transparent bg-error-container text-on-error-container'
          : 'border-success/30 bg-success/10 text-success'
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function RetryPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Notice error>
      <p>{message}</p>
      <Button size="sm" variant="secondary" className="mt-3" onClick={onRetry}>
        Retry
      </Button>
    </Notice>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="space-y-3 rounded-xl bg-surface-low p-6 text-center sm:p-10">
      <span className="mx-auto grid size-16 place-items-center rounded-[40%] bg-secondary-container text-on-secondary-container">
        <Inbox aria-hidden="true" />
      </span>
      <div role="status">
        <h2 className="font-display text-lg font-bold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export function CardSkeletons({ label, count = 6 }: { label: string; count?: number }) {
  return (
    <div role="status" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, index) => (
        <Card key={index} className="space-y-4 motion-shimmer">
          <div className="size-12 rounded-full bg-primary-container" />
          <div className="h-6 w-3/4 rounded-pill bg-surface-raised" />
          <div className="h-4 rounded-pill bg-surface-raised" />
          <div className="h-4 w-2/3 rounded-pill bg-surface-raised" />
        </Card>
      ))}
    </div>
  );
}

export function Snackbar({ children }: { children: ReactNode }) {
  return (
    <MotionPanel className="md-snackbar text-md-body-md" role="status">
      {children}
    </MotionPanel>
  );
}
export function Progress({ label }: { label: string }) {
  return (
    <div className="space-y-2 text-sm text-text-muted" role="status">
      <span className="md-progress" aria-hidden="true" />
      {label}
    </div>
  );
}
