import React from 'react';

export type BadgeVariant = 'default' | 'primary' | 'accent' | 'success' | 'navy';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'border-border bg-surface-raised text-text-muted',
  primary: 'border-transparent bg-primary-container text-on-primary-container',
  accent: 'border-transparent bg-tertiary-container text-on-tertiary-container',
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
      className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-md-label-md font-semibold ${
        mono ? 'font-mono' : ''
      } ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
