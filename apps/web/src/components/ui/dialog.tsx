'use client';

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
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-auto rounded-xl border-[1.5px] border-border bg-surface p-4 text-text backdrop:bg-text/50 sm:p-6 ${className}`}
    >
      {children}
    </dialog>
  );
}
