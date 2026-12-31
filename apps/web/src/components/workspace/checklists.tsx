'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/field';
import { Notice, EmptyState } from '@/components/ui/feedback';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SectionHeader } from '@/components/ui/section-header';
import { ActionDialog, useRecords, useAction } from '@/components/operations';
import { type WorkspaceRights } from '@/lib/workspace';
import { apiClient } from '@/lib/api-client';
import { type ChecklistResponse, type ChecklistRunResponse } from '@csi/shared';
export function Checklists({ path, rights }: { path: string; rights: WorkspaceRights }) {
  const url = path + '/checklists';
  const runsUrl = path + '/checklist-runs';
  const lists = useRecords<ChecklistResponse[]>(url);
  const runs = useRecords<ChecklistRunResponse[]>(runsUrl);
  const [dialog, setDialog] = useState<'create' | ChecklistRunResponse>();
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('');
  const action = useAction();
  return (
    <>
      <SectionHeader title="Checklists" />
      <Button disabled={action.busy} onClick={() => setDialog('create')}>
        New checklist
      </Button>
      {lists.feedback}

      {message && <Notice>{message}</Notice>}
      {lists.data && !lists.data.length && <EmptyState title="No checklists yet" />}
      {lists.data?.map((list) => (
        <Card key={list.id} className="space-y-3 break-words">
          <h3 className="font-display text-xl font-bold">{list.title}</h3>
          {list.description && <p>{list.description}</p>}
          <p className="text-sm text-text-muted">
            {list.completedItems} of {list.totalItems} complete
          </p>
          {list.items.map((item) => (
            <label key={item.id} className="flex min-h-11 items-center gap-3">
              <input
                className="h-5 w-5 shrink-0"
                type="checkbox"
                disabled={action.busy}
                checked={item.isCompleted}
                onChange={() => {
                  setMessage('');
                  setTarget(list.id);
                  void action.run(async () => {
                    await apiClient.patch(url + '/' + list.id + '/items/' + item.id, {
                      isCompleted: !item.isCompleted,
                    });
                    lists.refresh();
                    setMessage('Checklist updated.');
                  });
                }}
              />
              <span className="min-w-0">{item.title}</span>
            </label>
          ))}
          <Button
            variant="secondary"
            disabled={action.busy || !runs.data}
            onClick={() => {
              setMessage('');
              setTarget(list.id);
              void action.run(async () => {
                await apiClient.post(runsUrl, { checklistId: list.id });
                runs.reload();
                setMessage('Checklist run started.');
              });
            }}
          >
            Start run
          </Button>
          {target === list.id && action.feedback}
        </Card>
      ))}
      <SectionHeader title="Checklist runs" />
      {runs.feedback}
      {runs.data && !runs.data.length && <p>No runs yet.</p>}
      {runs.data?.map((run) => (
        <Card key={run.id} className="space-y-3 break-words">
          <h3 className="font-display text-lg font-bold">
            {run.checklistTitle || 'Checklist run'}
          </h3>
          <Badge>{run.status.replaceAll('_', ' ')}</Badge>
          <p className="text-sm">
            {run.signedOffBy?.fullName} {run.signOffNotes}
          </p>
          {rights.canReview && run.status !== 'signed_off' && (
            <Button disabled={action.busy} onClick={() => setDialog(run)}>
              Sign off
            </Button>
          )}
        </Card>
      ))}
      {dialog && (
        <ActionDialog
          motion
          title={dialog === 'create' ? 'New checklist' : 'Sign off checklist'}
          confirm={dialog === 'create' ? 'Create checklist' : 'Confirm sign-off'}
          onDismiss={() => setDialog(undefined)}
          onSubmit={async (form) => {
            if (dialog === 'create') {
              const items = String(form.get('items'))
                .split(/\r?\n/)
                .map((line) => line.trim())
                .filter(Boolean)
                .map((title, orderIndex) => ({ title, orderIndex }));
              if (!items.length || items.some((i) => i.title.length < 2 || i.title.length > 255))
                throw new Error('Enter one or more items of 2 to 255 characters each.');
              await apiClient.post(url, {
                title: form.get('title'),
                description: form.get('description'),
                isTemplate: true,
                items,
              });
              setMessage('Checklist created.');
              lists.reload();
            } else {
              await apiClient.post(runsUrl + '/' + dialog.id + '/sign-off', {
                signOffNotes: form.get('notes'),
              });
              setMessage('Checklist signed off.');
              runs.reload();
            }
          }}
        >
          {dialog === 'create' ? (
            <>
              <Input id="title" name="title" label="Title" required minLength={3} maxLength={255} />
              <Textarea
                id="description"
                name="description"
                label="Description"
                optional
                maxLength={4000}
              />
              <Textarea
                id="items"
                name="items"
                label="Items"
                hint="One item per line"
                rows={5}
                required
              />
            </>
          ) : (
            <>
              <p>{dialog.checklistTitle}</p>
              <Textarea id="notes" name="notes" label="Sign-off notes" optional maxLength={2000} />
            </>
          )}
        </ActionDialog>
      )}
    </>
  );
}
