import React from 'react';

export type BadgeVariant = 'default' | 'primary' | 'accent' | 'success' | 'navy';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'border-border bg-surface-raised text-text-muted',
  primary: 'border-primary/25 bg-primary/10 text-primary-hover',
  accent: 'border-accent/25 bg-accent/5 text-accent',
  success: 'border-success/25 bg-success/10 text-success',
  navy: 'border-text/20 bg-text text-surface',
};

interface BadgeProps {
  variant?: BadgeVariant;
  mono?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Badge({
  variant = 'default',
  mono = false,
  className = '',
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 text-xs font-semibold ${
        mono ? 'font-mono' : ''
      } ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
