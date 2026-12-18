'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/field';
import { Notice, EmptyState } from '@/components/ui/feedback';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SectionHeader } from '@/components/ui/section-header';
import { ActionDialog, useRecords, useAction } from '@/components/operations';
import { type WorkspaceRights, options } from '@/lib/workspace';
import { apiClient } from '@/lib/api-client';
import {
  type TaskListResponse,
  type TaskResponse,
  type CommitteeMemberItem,
  ALL_TASK_STATUSES,
  ALL_TASK_PRIORITIES,
} from '@csi/shared';
import { memberDate } from '@/lib/member-records';

const statuses = options(ALL_TASK_STATUSES).map((o) => (
  <option key={o.value} value={o.value}>
    {o.label}
  </option>
));
const priorities = options(ALL_TASK_PRIORITIES).map((o) => (
  <option key={o.value} value={o.value}>
    {o.label}
  </option>
));

export function Tasks({
  path,
  rights,
  members,
}: {
  path: string;
  rights: WorkspaceRights;
  members: CommitteeMemberItem[];
}) {
  const url = path + '/tasks';
  const { data, feedback, reload } = useRecords<TaskListResponse>(url);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [dialog, setDialog] = useState<'create' | TaskResponse>();
  const [message, setMessage] = useState('');
  const action = useAction();
  const tasks = data?.tasks.filter(
    (t) => (!status || t.status === status) && (!priority || t.priority === priority),
  );
  return (
    <>
      <SectionHeader title="Committee tasks" />
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Select
          id="status"
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          {statuses}
        </Select>
        <Select
          id="priority"
          label="Priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option value="">All priorities</option>
          {priorities}
        </Select>
        <Button size="lg" disabled={action.busy} onClick={() => setDialog('create')}>
          New task
        </Button>
      </div>
      {feedback}
      {action.feedback}
      {message && <Notice>{message}</Notice>}
      {tasks && !tasks.length && <EmptyState title="No matching tasks" />}
      {tasks?.map((t) => (
        <Card key={t.id} className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="space-y-2 break-words">
            <Badge variant="primary">{t.priority} priority</Badge>
            <h3 className="font-display text-xl font-bold">{t.title}</h3>
            <p className="whitespace-pre-wrap text-sm">{t.description}</p>
            <p className="text-sm text-text-muted">
              {t.assignedTo?.fullName || 'Unassigned'}
              {t.dueDate && ' · Due ' + memberDate(t.dueDate)}
            </p>
          </div>
          <div className="space-y-3">
            <Select
              label="Task status"
              id={'task-' + t.id}
              disabled={action.busy}
              value={t.status}
              onChange={(e) => {
                const status = e.target.value;
                setMessage('');
                void action.run(async () => {
                  await apiClient.patch(url + '/' + t.id, { status });
                  reload();
                  setMessage('Task status updated.');
                });
              }}
            >
              {statuses}
            </Select>
            {rights.canDelete(t.createdById) && (
              <Button variant="secondary" disabled={action.busy} onClick={() => setDialog(t)}>
                Delete task
              </Button>
            )}
          </div>
        </Card>
      ))}
      {dialog && (
        <ActionDialog
          title={dialog === 'create' ? 'Create task' : 'Delete task?'}
          confirm={dialog === 'create' ? 'Create task' : 'Confirm deletion'}
          onDismiss={() => setDialog(undefined)}
          onSubmit={async (form) => {
            if (dialog === 'create') {
              const due = form.get('due');
              await apiClient.post(url, {
                title: form.get('title'),
                description: form.get('description'),
                priority: form.get('priority'),
                assignedToId: form.get('assignee') || undefined,
                dueDate: due ? new Date(String(due)).toISOString() : undefined,
              });
              setStatus('');
              setPriority('');
              setMessage('Task created.');
            } else {
              await apiClient.delete(url + '/' + dialog.id);
              setMessage('Task deleted.');
            }
            reload();
          }}
        >
          {dialog === 'create' ? (
            <>
              <Input label="Title" name="title" id="title" required minLength={3} maxLength={255} />
              <Textarea
                label="Description"
                id="description"
                name="description"
                optional
                maxLength={4000}
              />
              <Select label="Priority" name="priority" id="task-priority" defaultValue="medium">
                {priorities}
              </Select>
              <Select label="Assign to" name="assignee" id="assignee">
                <option value="">Unassigned</option>
                {members
                  .filter((m) => m.isActive)
                  .map((m) => (
                    <option key={m.userId + m.roleCode} value={m.userId}>
                      {m.name}
                    </option>
                  ))}
              </Select>
              <Input type="datetime-local" label="Due (local time)" name="due" id="due" optional />
            </>
          ) : (
            <p>{dialog.title} will be removed from this committee.</p>
          )}
        </ActionDialog>
      )}
    </>
  );
}
