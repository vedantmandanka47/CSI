'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { SectionHeader } from '@/components/ui/section-header';
import type { parsePublicStatus } from '@/lib/public-data';

type Status = ReturnType<typeof parsePublicStatus>;
const DriveContext = createContext<Status>(null);

export function DriveProvider({ initial, children }: { initial: Status; children: ReactNode }) {
  const [status, setStatus] = useState(initial);
  const at = status?.refreshAt;

  // The server supplies the first snapshot. Only recheck status when a boundary
  // passes, without fetching the event calendar or replacing the open FAQ.
  useEffect(() => {
    if (!at) return;
    const deadline = at;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number;
    async function refresh() {
      try {
        const [response, { parsePublicStatus }] = await Promise.all([
          fetch('/api/public/status', { cache: 'no-store', signal }),
          import('@/lib/public-data'),
        ]);
        const next = response.ok ? parsePublicStatus(await response.json()) : null;
        if (!signal.aborted) setStatus(next);
      } catch {
        if (!signal.aborted) setStatus(null);
      }
    }
    function schedule() {
      window.clearTimeout(timer);
      const remaining = deadline - Date.now();
      if (remaining > 0) {
        timer = window.setTimeout(schedule, Math.min(remaining, 2_147_483_647));
      } else if (document.visibilityState === 'visible') {
        document.removeEventListener('visibilitychange', schedule);
        void refresh();
      }
    }
    document.addEventListener('visibilitychange', schedule);
    schedule();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [at]);

  return <DriveContext.Provider value={status}>{children}</DriveContext.Provider>;
}

export function DriveLabel() {
  const status = useContext(DriveContext);
  return (
    <div
      role="status"
      className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-wider text-text-muted"
    >
      <span
        className={`h-2 w-2 rounded-full ${status?.open ? 'bg-success' : 'bg-primary'}`}
        aria-hidden="true"
      />
      <span>
        {status
          ? status.open
            ? 'Membership enrollment open'
            : 'Membership enrollment closed'
          : 'Membership status unavailable'}
      </span>
    </div>
  );
}

export function DriveDetails() {
  const status = useContext(DriveContext);
  return (
    <SectionHeader
      inverted
      title="Branch membership"
      description={
        status?.message ?? 'Membership status is unavailable. Check back soon for enrollment dates.'
      }
    />
  );
}
