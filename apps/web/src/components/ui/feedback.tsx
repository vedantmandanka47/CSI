import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from './button';
import { Card } from './card';

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const Icon = error ? AlertCircle : CheckCircle2;
  return (
    <div role={error ? 'alert' : 'status'} className={`flex items-start gap-2 rounded-md border-[1.5px] p-4 text-sm font-medium ${
      error ? 'border-danger/40 bg-danger/10 text-danger' : 'border-success/30 bg-success/10 text-success'
    }`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function RetryPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Notice error>
      <p>{message}</p>
      <Button size="sm" variant="secondary" className="mt-3" onClick={onRetry}>Retry</Button>
    </Notice>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="space-y-3 p-6 text-center sm:p-10">
      <div role="status"><h2 className="font-display text-lg font-bold">{title}</h2></div>
      {children}
    </div>
  );
}

export function CardSkeletons({ label, count = 6 }: { label: string; count?: number }) {
  return (
    <div role="status" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, index) => (
        <Card key={index} className="space-y-4 motion-safe:animate-pulse">
          <div className="h-12 w-12 rounded bg-surface-raised" />
          <div className="h-6 w-3/4 rounded bg-surface-raised" />
          <div className="h-4 rounded bg-surface-raised" />
          <div className="h-4 w-2/3 rounded bg-surface-raised" />
        </Card>
      ))}
    </div>
  );
}
