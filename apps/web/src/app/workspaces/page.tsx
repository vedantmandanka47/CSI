'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { type WorkspacesListResponse } from '@csi/shared';
import { OperationsPage, useRecords } from '@/components/operations';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, Progress } from '@/components/ui/feedback';
import { memberDate } from '@/lib/member-records';

export default function Workspaces() {
  return (
    <OperationsPage memberFeedback workspace title="Workspaces">
      <Directory />
    </OperationsPage>
  );
}
function Directory() {
  const router = useRouter();
  const { data, feedback } = useRecords<WorkspacesListResponse>('/me/workspaces');
  const single =
    data && !data.isExecutive && data.workspaces.length === 1 ? data.workspaces[0] : undefined;
  useEffect(() => {
    if (single) router.replace('/workspaces/' + encodeURIComponent(single.code));
  }, [router, single]);
  if (!data) return feedback;
  if (single) return <Progress label={'Opening ' + single.name + '…'} />;
  if (!data.workspaces.length)
    return (
      <EmptyState title="No active workspaces">
        Your committees appear here when your assignment begins.
      </EmptyState>
    );
  return (
    <div className="workspace-directory grid gap-3">
      {data.workspaces.map((ws) => (
        <Card key={ws.id} className="flex min-w-0 flex-col items-start gap-4 break-words">
          <Badge variant="primary">{ws.userRoleName}</Badge>
          <h2 className="font-display text-xl font-bold">{ws.name}</h2>
          <p className="text-sm text-text-muted">{ws.description}</p>
          <p className="text-sm">
            {ws.isExecutiveOversight
              ? 'Executive oversight'
              : ws.termEnd
                ? 'Until ' + memberDate(ws.termEnd)
                : 'Since ' + memberDate(ws.termStart)}
          </p>
          <ButtonLink
            className="mt-auto w-full whitespace-normal [overflow-wrap:anywhere]"
            variant="secondary"
            href={'/workspaces/' + encodeURIComponent(ws.code)}
          >
            Open {ws.name}
          </ButtonLink>
        </Card>
      ))}
    </div>
  );
}
