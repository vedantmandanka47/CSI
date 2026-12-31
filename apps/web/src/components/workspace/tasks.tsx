'use client';
import { useState } from 'react';
import { Discussion, type LibraryData } from './library';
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
  library,
  refresh,
  events,
}: {
  path: string;
  rights: WorkspaceRights;
  members: CommitteeMemberItem[];
  library?: LibraryData;
  refresh: () => void;
  events: { id: string; title: string; startsAt: string }[];
}) {
  const url = path + '/tasks';
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [page, setPage] = useState(1),
    [owner, setOwner] = useState('');
  const { data, feedback, reload } = useRecords<TaskListResponse>(
    url +
      '?limit=20&page=' +
      page +
      (owner ? '&assignedToId=' + owner : '') +
      (status ? '&status=' + status : '') +
      (priority ? '&priority=' + priority : ''),
  );
  const [editing, setEditing] = useState<TaskResponse>();
  const open =
    library?.assignments?.filter((t) => !['completed', 'cancelled'].includes(t.status)) ?? [];
  const overdue = (t: { dueDate: string | null; status: string }) =>
    !!t.dueDate && new Date(t.dueDate) < new Date() && ['todo', 'in_progress'].includes(t.status);
  const owners = new Map(open.map((t) => [t.assignedToId, t.assignedTo?.name ?? 'Unassigned']));
  const [dialog, setDialog] = useState<'create' | TaskResponse>();
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('');
  const action = useAction();
  const tasks = data?.tasks;
  return (
    <>
      <SectionHeader title="Committee tasks" />
      <div className="flex flex-wrap gap-2">
        <Button
          variant={owner ? 'secondary' : 'primary'}
          onClick={() => {
            setOwner('');
            setPage(1);
          }}
        >
          All tasks
        </Button>
        <Button
          variant={owner === rights.userId ? 'primary' : 'secondary'}
          onClick={() => {
            setOwner(rights.userId);
            setPage(1);
          }}
        >
          My tasks
        </Button>
      </div>
      {(rights.lead || rights.head) && (
        <Card>
          <h3 className="font-bold mb-2">Workload</h3>
          {!open.length && <p>No open tasks.</p>}
          {Array.from(owners, ([id, name]) => {
            const work = open.filter((t) => t.assignedToId === id);
            return (
              <Button
                size="sm"
                variant="ghost"
                key={id ?? 'none'}
                disabled={!id}
                className="max-w-full whitespace-normal"
                onClick={() => {
                  setOwner(id ?? '');
                  setPage(1);
                }}
              >
                {name} · {work.length} open · {work.filter(overdue).length} overdue
              </Button>
            );
          })}
        </Card>
      )}
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Select
          id="status"
          label="Status"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          {statuses}
        </Select>
        <Select
          id="priority"
          label="Priority"
          value={priority}
          onChange={(e) => {
            setPage(1);
            setPriority(e.target.value);
          }}
        >
          <option value="">All priorities</option>
          {priorities}
        </Select>
        {rights.lead && (
          <Button
            size="lg"
            disabled={action.busy}
            onClick={() => {
              setMessage('');
              setDialog('create');
            }}
          >
            New task
          </Button>
        )}
      </div>
      {feedback}

      {message && <Notice>{message}</Notice>}
      {tasks && !tasks.length && <EmptyState title="No matching tasks" />}
      {tasks?.map((t) => (
        <Card key={t.id} className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="space-y-2 break-words">
            <Badge variant="primary">{t.priority} priority</Badge>
            {t.official && <p>Official work · Use Submissions for review</p>}
            {overdue(t) && <strong className="block">Overdue</strong>}
            <h3 className="font-display text-xl font-bold">{t.title}</h3>
            <p className="whitespace-pre-wrap text-sm">{t.description}</p>
            <p className="text-sm text-text-muted">
              {t.assignedTo?.fullName || 'Unassigned'}
              {t.dueDate && ' · Due ' + memberDate(t.dueDate)}
            </p>
            {library && <Discussion data={library} path={path} taskId={t.id} refresh={refresh} />}
          </div>
          <div className="space-y-3">
            <Select
              label="Task status"
              id={'task-' + t.id}
              disabled={
                action.busy ||
                !!(t.official && t.status === 'review') ||
                (!rights.lead &&
                  t.assignedToId !== rights.userId &&
                  !(rights.head && t.status === 'completed'))
              }
              value={t.status}
              onChange={(e) => {
                const status = e.target.value;
                setMessage('');
                setTarget(t.id);
                void action.run(async () => {
                  await apiClient.patch(url + '/' + t.id, { status });
                  reload();
                  refresh();
                  setMessage('Task status updated.');
                });
              }}
            >
              {ALL_TASK_STATUSES.filter(
                (s) =>
                  s === t.status ||
                  (t.status === 'completed'
                    ? (rights.head || rights.lead) && ['todo', 'in_progress'].includes(s)
                    : s === 'completed'
                      ? !t.official && t.assignedToId === rights.userId
                      : s === 'cancelled'
                        ? rights.lead
                        : s !== 'review'),
              ).map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll('_', ' ')}
                </option>
              ))}
            </Select>
            {target === t.id && action.feedback}
            {rights.lead && (
              <Button
                variant="secondary"
                disabled={!!(t.official && t.status === 'review')}
                onClick={() => {
                  setEditing(t);
                  setDialog('create');
                }}
              >
                Edit task
              </Button>
            )}
            {rights.lead &&
              !library?.comments.some((c) => c.taskId === t.id) &&
              !library?.versions.some((v) => v.taskId === t.id) && (
                <Button variant="secondary" disabled={action.busy} onClick={() => setDialog(t)}>
                  Delete task
                </Button>
              )}
          </div>
        </Card>
      ))}
      {page > 1 && <Button onClick={() => setPage(page - 1)}>Previous</Button>}
      {data && data.total > page * 20 && <Button onClick={() => setPage(page + 1)}>Next</Button>}
      {dialog && (
        <ActionDialog
          motion
          title={dialog === 'create' ? (editing ? 'Save task' : 'Create task') : 'Delete task?'}
          confirm={
            dialog === 'create' ? (editing ? 'Save task' : 'Create task') : 'Confirm deletion'
          }
          onDismiss={() => {
            setDialog(undefined);
            setEditing(undefined);
          }}
          onSubmit={async (form) => {
            if (dialog === 'create') {
              const due = form.get('due');
              const payload = {
                eventId: form.get('event') || null,
                title: form.get('title'),
                description: form.get('description'),
                priority: form.get('priority'),
                assignedToId: form.get('assignee') || null,
                dueDate: due ? new Date(String(due)).toISOString() : null,
              };
              if (editing) await apiClient.patch(url + '/' + editing.id, payload);
              else await apiClient.post(url, { ...payload, official: form.has('official') });
              setPage(1);
              setOwner('');
              setStatus('');
              setPriority('');
              setMessage(editing ? 'Task saved.' : 'Task created.');
            } else {
              await apiClient.delete(url + '/' + dialog.id);
              setMessage('Task deleted.');
            }
            reload();
            refresh();
          }}
        >
          {dialog === 'create' ? (
            <>
              {!editing && (
                <label>
                  <input type="checkbox" name="official" /> Require official submission and approval
                </label>
              )}
              <Select
                label="Event"
                name="event"
                id="task-event"
                defaultValue={editing?.eventId ?? ''}
              >
                <option value="">No event</option>
                {editing?.eventId && !events.some((e) => e.id === editing.eventId) && (
                  <option value={editing.eventId}>{editing.eventTitle}</option>
                )}
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </Select>
              <Input
                defaultValue={editing?.title}
                label="Title"
                name="title"
                id="title"
                required
                minLength={3}
                maxLength={255}
              />
              <Textarea
                label="Description"
                defaultValue={editing?.description ?? ''}
                id="description"
                name="description"
                optional
                maxLength={4000}
              />
              <Select
                label="Priority"
                name="priority"
                id="task-priority"
                defaultValue={editing?.priority ?? 'medium'}
              >
                {priorities}
              </Select>
              <Select
                defaultValue={editing?.assignedToId ?? ''}
                label="Assign to"
                name="assignee"
                id="assignee"
              >
                <option value="">Unassigned</option>
                {members
                  .filter((m) => m.isActive)
                  .map((m) => (
                    <option key={m.userId + m.roleCode} value={m.userId}>
                      {m.name}
                    </option>
                  ))}
              </Select>
              <Input
                defaultValue={
                  editing?.dueDate
                    ? new Date(
                        Date.parse(editing.dueDate) -
                          new Date(editing.dueDate).getTimezoneOffset() * 60000,
                      )
                        .toISOString()
                        .slice(0, 16)
                    : ''
                }
                type="datetime-local"
                label="Due (local time)"
                name="due"
                id="due"
                optional
              />
            </>
          ) : (
            <p>{dialog.title} will be removed from this committee.</p>
          )}
        </ActionDialog>
      )}
    </>
  );
}
