import type { ReactNode } from 'react';
import { Button } from './button';

export function TableRegion({ label, children, className = '' }: {
  label: string; children: ReactNode; className?: string;
}) {
  return (
    <div tabIndex={0} role="region" aria-label={label}
      className={`md-table max-w-full overflow-auto focus-visible:-outline-offset-2 ${className}`}>
      {children}
    </div>
  );
}

export function Pagination({ page, totalPages, onChange, disabled }: {
  page: number; totalPages: number; onChange: (page: number) => void; disabled: boolean;
}) {
  if (totalPages < 2) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span aria-live="polite" className="font-mono text-xs text-text-muted">
        {page} / {totalPages}
      </span>
      <Button size="sm" variant="secondary" disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}

export function FilterToolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-col flex-wrap gap-4 lg:flex-row lg:items-center lg:justify-between">{children}</div>;
}
