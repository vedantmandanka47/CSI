import React from 'react';

interface CardProps {
  interactive?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Card({ interactive = false, className = '', children }: CardProps) {
  return (
    <div
      className={`rounded-lg border-[1.5px] border-border bg-surface p-6 ${
        interactive
          ? 'transition-colors hover:border-border-strong focus-within:border-primary motion-reduce:transition-none'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
