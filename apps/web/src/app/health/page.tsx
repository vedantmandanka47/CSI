'use client';

import { OperationsPage, useRecords } from '@/components/operations';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/feedback';
export default function Health() {
  return (
    <OperationsPage title="Service health" adminOnly>
      <Diagnostics />
    </OperationsPage>
  );
}
type Probe = { status: string; timestamp: string; database?: string };
function Diagnostics() {
  const live = useRecords<Probe>('/health');
  const ready = useRecords<Probe>('/health/ready');
  return (
    <>
      <div className="health-readout grid gap-3 sm:grid-cols-2">
        {[live, ready].map((probe, i) => {
          const title = i ? 'Database readiness' : 'API liveness';
          const ok = i
            ? probe.data?.status === 'ready' && probe.data.database === 'connected'
            : probe.data?.status === 'ok';
          return (
            <Card key={title} className="space-y-4">
              <h2 className="font-display text-xl font-bold">{title}</h2>
              {probe.error ? <Notice error>Probe unavailable</Notice> : probe.feedback}
              {probe.data && (
                <>
                  <Badge variant={ok ? 'success' : 'default'}>{ok ? 'Healthy' : 'Degraded'}</Badge>
                  <p className="text-sm text-text-muted">
                    Checked {new Date(probe.data.timestamp).toLocaleString()}
                  </p>
                </>
              )}
            </Card>
          );
        })}
      </div>
      <Button
        disabled={(!live.data && !live.error) || (!ready.data && !ready.error)}
        onClick={() => {
          live.reload();
          ready.reload();
        }}
      >
        Refresh checks
      </Button>
      <p className="text-sm text-text-muted">
        Only administrators can see this page. Infrastructure monitors can still access the public
        health probes.
      </p>
    </>
  );
}
