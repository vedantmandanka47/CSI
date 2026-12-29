import React from 'react';

interface CardProps {
  interactive?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Card({ interactive = false, className = '', children }: CardProps) {
  return (
    <div
      data-motion-card={interactive ? "interactive" : "surface"}
      className={`md-card min-w-0 rounded-xl border border-border bg-surface p-5 sm:p-6 ${
        interactive
          ? 'md-card-interactive hover:border-border-strong focus-within:border-primary motion-reduce:transition-none'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
