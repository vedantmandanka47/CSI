'use client';

import { exitVisual } from './motion-presence';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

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
    return () => {
      if (dialog.open) exitVisual(dialog);
      dialog.close();
    };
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
