'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface DialogProps {
  label: string;
  onDismiss: () => void;
  busy?: boolean;
  className: string;
  children: ReactNode;
}

export function Dialog({ label, onDismiss, busy, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      aria-busy={busy || undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onDismiss();
      }}
      className={`md-dialog m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-auto rounded-xl border border-border bg-surface-low p-5 text-text backdrop:bg-scrim/50 sm:p-7 ${className}`}
    >
      {children}
    </dialog>
  );
}

export function useReviewDialog(close: () => void) {
  const [closing, setClosing] = useState(false);
  useLayoutEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setClosing(false);
      close();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [closing, close]);
  function dismiss() {
    if (
      document.querySelector('.md-shell[data-input="pointer"] dialog[open]') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      setClosing(true);
    else close();
  }
  return { dismiss, closing, animation: closing ? 'workspace-close' : 'workspace-open' };
}
