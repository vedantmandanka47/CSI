import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

interface SectionHeaderProps {
  monoLabel?: string;
  as?: 'h1' | 'h2';
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  inverted?: boolean;
}

export function SectionHeader({
  monoLabel,
  as: Heading = 'h2',
  title,
  description,
  actionHref,
  actionLabel,
  inverted = false,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl space-y-2 text-left">
        {monoLabel && <span
          className={`block font-mono text-xs font-medium uppercase tracking-wider ${
            inverted ? 'text-surface/70' : 'text-text-muted'
          }`}
        >
          {monoLabel}
        </span>}
        <Heading
          className={`font-display font-bold tracking-tight ${Heading === 'h1' ? 'text-md-headline-lg sm:text-md-display-sm' : 'text-md-headline-sm sm:text-md-headline-md'} ${
            inverted ? 'text-surface' : 'text-text'
          }`}
        >
          {title}
        </Heading>
        {description && (
          <p className={`text-md-body-lg leading-relaxed ${inverted ? 'text-surface/75' : 'text-text-muted'}`}>
            {description}
          </p>
        )}
      </div>

      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className={`group inline-flex items-center gap-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm ${
            inverted ? 'text-surface hover:text-surface/80' : 'text-primary hover:underline'
          }`}
        >
          <span>{actionLabel}</span>
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}
