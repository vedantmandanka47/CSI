'use client';
import { useState } from 'react';
import { appointmentRoles, editablePermissions } from '@csi/shared';
import { ActionDialog, useAction, useRecords } from '@/components/operations';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { apiClient } from '@/lib/api-client';
import type { Account } from './account-editor';

type Access = {
  version: number;
  deputy: boolean;
  protectedOffice: boolean;
  permissions: string[];
  rules: { permission: string; allow: boolean }[];
  committees: { id: string; name: string }[];
  assignments: {
    id: string;
    role: { code: string };
    committeeId: string | null;
    termStart: string;
    termEnd: string | null;
  }[];
};
const labels: Record<string, string> = {
  president: 'President',
  vp: 'Vice President',
  treasurer: 'Treasurer',
  core: 'Head',
  subcore: 'Executive',
  mentor: 'Mentor',
  faculty: 'Faculty Advisor',
  member: 'Member',
  finance: 'Finance',
  'self.dashboard': 'Dashboard',
  'self.idcard': 'Member ID',
  'event.register': 'Register for events',
  'event.create': 'Create events',
  'event.edit': 'Edit events',
  'attendance.take': 'Take attendance',
  'assets.upload': 'Upload assets',
  'venue.book': 'Book venues',
  'export.data': 'Export data',
};
type Preview = { descriptions: string[]; digest: string };
export function PersonAccess({ person }: { person: Account }) {
  const path = '/admin/people/' + person.id + '/access';
  const { data, feedback, refresh } = useRecords<Access>(path);
  const action = useAction();
  const [kind, setKind] = useState('rule');
  const [role, setRole] = useState('core');
  const [saved, setSaved] = useState(false);
  const [review, setReview] = useState<Preview & { batch: unknown }>();
  if (!data) return <>{feedback}</>;
  const team = (id: string | null) => data.committees.find((c) => c.id === id)?.name;
  const scoped = role === 'core' || role === 'subcore';
  const removable = data.assignments.filter(
    (a) => !['president', 'member', 'admin'].includes(a.role.code),
  );
  const title = (a: Access['assignments'][number]) =>
    [
      labels[a.role.code] ?? a.role.code,
      team(a.committeeId),
      new Date(a.termStart).toLocaleDateString('en-IN') +
        ' – ' +
        (a.termEnd ? new Date(a.termEnd).toLocaleDateString('en-IN') : 'Open'),
    ]
      .filter(Boolean)
      .join(' · ');
  return (
    <section
      aria-label={'Roles and access for ' + person.name}
      className="space-y-4 rounded-lg border border-border p-4"
    >
      <h3 className="font-bold">Current and scheduled roles</h3>
      {data.assignments.map((a) => (
        <p key={a.id} className="text-sm">
          {title(a)}
        </p>
      ))}
      {!data.assignments.length && <p>No appointments</p>}
      {data.protectedOffice ? (
        <p>This leadership account is protected. Use the appropriate handover process.</p>
      ) : (
        <>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const value = (key: string) => String(form.get(key));
              setSaved(false);
              void action.run(async () => {
                let change;
                if (kind === 'rule')
                  change = {
                    kind,
                    subject: person.id,
                    permission: value('permission'),
                    value: value('value'),
                  };
                else if (kind === 'end') change = { kind, id: value('appointment') };
                else
                  change = {
                    kind,
                    userId: person.id,
                    role,
                    ...(scoped ? { committeeId: value('committee') } : {}),
                    start: new Date(value('start')).toISOString(),
                    end: new Date(value('end')).toISOString(),
                  };
                const batch = { changes: [change], version: data.version, reason: value('reason') };
                const result = await apiClient.post<Preview>(path, { batch });
                setReview({ ...result, batch });
              });
            }}
          >
            <Select
              id="access-kind"
              label="Change"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="rule">Change individual access</option>
              <option value="appoint">Add a role</option>
              {removable.length > 0 && <option value="end">End a role</option>}
            </Select>
            {kind === 'rule' ? (
              <>
                <Select id="access-permission" label="Page or action" name="permission">
                  {editablePermissions.map((p) => {
                    const rule = data.rules.find((r) => r.permission === p);
                    return (
                      <option key={p} value={p}>
                        {labels[p]} · {data.permissions.includes(p) ? 'Allowed' : 'Denied'}
                        {rule ? ' (override)' : ' (default)'}
                      </option>
                    );
                  })}
                </Select>
                <Select id="access-value" label="New access" name="value" required defaultValue="">
                  <option value="">Choose access</option>
                  <option value="allow">Allow</option>
                  <option value="deny">Deny</option>
                  <option value="inherit">Restore role default</option>
                </Select>
                <p className="text-sm text-text-muted">
                  Individual choices override role defaults. Committee scope and approval
                  requirements still apply.
                </p>
              </>
            ) : kind === 'end' ? (
              <Select id="appointment" name="appointment" label="Appointment to end">
                {removable.map((a) => (
                  <option key={a.id} value={a.id}>
                    {title(a)}
                  </option>
                ))}
              </Select>
            ) : (
              <>
                <Select
                  id="access-role"
                  label="Role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  {appointmentRoles
                    .filter((r) => !data.deputy || r !== 'vp')
                    .map((r) => (
                      <option value={r} key={r}>
                        {labels[r]}
                      </option>
                    ))}
                </Select>
                {scoped && (
                  <Select label="Committee" id="access-team" name="committee" required>
                    <option value="">Choose committee</option>
                    {data.committees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    id="access-start"
                    label="Starts (local time)"
                    name="start"
                    type="datetime-local"
                    required
                  />
                  <Input
                    id="access-end"
                    label="Ends (local time)"
                    name="end"
                    type="datetime-local"
                    required
                  />
                </div>
              </>
            )}
            <Input
              id="access-reason"
              name="reason"
              label="Reason for change"
              minLength={3}
              maxLength={300}
              required
            />
            <Button type="submit" isLoading={action.busy}>
              Preview change
            </Button>
          </form>
          {review && (
            <ActionDialog
              motion
              title={'Review access for ' + person.name}
              confirm="Apply change"
              onDismiss={() => setReview(undefined)}
              onSubmit={async () => {
                await apiClient.post(path, { batch: review.batch, digest: review.digest });
                setSaved(true);
                setKind('rule');
                refresh();
              }}
            >
              {review.descriptions.map((d) => (
                <p key={d}>{d}</p>
              ))}
            </ActionDialog>
          )}
        </>
      )}
      {action.feedback}
      {saved && !review && <p role="status">Access updated for {person.name}.</p>}
    </section>
  );
}
