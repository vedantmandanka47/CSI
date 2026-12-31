'use client';
import { ActionDialog } from '@/components/operations';
import { Notice, EmptyState } from '@/components/ui/feedback';
import { useState } from 'react';
import { PermissionCode } from '@csi/shared';
import { OperationsPage, useRecords } from '@/components/operations';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/field';
import { useAuth } from '@/components/auth-context';
import { apiClient } from '@/lib/api-client';
import { AccountEditor, type Account, type Editor } from './account-editor';
import { PersonAccess } from './person-access';
import { Transfer } from '../transfer';

export default function People() {
  return (
    <OperationsPage
      memberFeedback
      permission={PermissionCode.ROSTER_MANAGE}
      title="Manage accounts"
    >
      <Directory />
    </OperationsPage>
  );
}
function Directory() {
  const { user } = useAuth();
  const president = user?.roles.includes('president');
  const [accessId, setAccessId] = useState<string>();
  const [editor, setEditor] = useState<Editor>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState<Account>();
  const { data, feedback, reload } = useRecords<{
    preview?: boolean;
    data: Account[];
    meta: { total_pages: number; total: number };
  }>('/users?' + new URLSearchParams({ page: String(page), per_page: '25', q: search }), 200);
  return (
    <>
      {president && (
        <div className="action-shelf flex flex-wrap items-center gap-3">
          {data?.preview && (
            <p className="w-full text-sm text-text-muted">
              Local preview. Use synthetic details and @example.test addresses only. Roster edits
              persist locally. Password changes and email delivery are simulated.
            </p>
          )}
          <Button
            onClick={() => {
              setMessage('');
              setEditor({ kind: 'create' });
            }}
          >
            Create account
          </Button>
          <MemberExport />
          <ButtonLink variant="secondary" href="/admin/settings">
            Manage appointments
          </ButtonLink>
          <ButtonLink variant="secondary" href="/admin/payments">
            Membership expiry
          </ButtonLink>
          <span className="text-sm text-text-muted">
            Includes all member statuses. Excludes applicants and ignores search filters.
          </span>
        </div>
      )}
      {target && (
        <ActionDialog
          motion
          title={
            (target.status === 'active' ? 'Suspend ' : 'Restore access for ') + target.name + '?'
          }
          confirm={target.status === 'active' ? 'Confirm suspension' : 'Confirm restoration'}
          onDismiss={() => setTarget(undefined)}
          onSubmit={async (form) => {
            const suspend = target.status === 'active';
            await apiClient.patch('/users/' + target.id + '/status', {
              status: suspend ? 'inactive' : 'active',
              reason: form.get('reason'),
            });
            setMessage(target.name + (suspend ? ' suspended.' : ' restored.'));
            setAccessId(undefined);
            reload();
          }}
        >
          <p className="break-all">{target.email}</p>
          <p>
            {target.status === 'active'
              ? 'This prevents sign-in until access is restored.'
              : 'This reactivates the account.'}
          </p>
          <Input
            name="reason"
            id="status-reason"
            required
            maxLength={255}
            label="Reason for change"
          />
        </ActionDialog>
      )}
      {editor && (
        <AccountEditor
          editor={editor}
          close={() => setEditor(undefined)}
          onSaved={(msg) => {
            setMessage(msg);
            if (editor.kind === 'create') {
              setPage(1);
              setSearch('');
            }
            if (editor.kind === 'erase' && page > 1 && data?.data.length === 1) setPage(page - 1);
            reload();
          }}
        />
      )}
      <Input
        label="Search by name, enrollment or email"
        type="search"
        id="search"
        value={search}
        onChange={(e) => {
          setMessage('');
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      {feedback}
      {message && <Notice>{message}</Notice>}
      {data && !data.data.length && <EmptyState title="No matching accounts" />}
      {data && (
        <>
          <p className="text-sm text-text-muted">
            {data.meta.total} {search ? 'matching ' : ''}accounts
          </p>
          <div className="account-list grid gap-3">
            {data.data.map((p) => (
              <Card key={p.id} className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{p.name}</h2>
                    <p className="break-all text-sm">{p.email}</p>
                  </div>
                  <span className="rounded-full bg-surface-raised px-3 py-1 text-sm">
                    {p.applicant ? 'Applicant · ' : ''}
                    {p.status}
                  </span>
                </div>
                <p className="text-sm text-text-muted">
                  {[
                    p.enrollment_no,
                    p.branch,
                    p.year && 'Year ' + p.year,
                    p.phone,
                    p.membership_expires_at &&
                      'Valid until ' +
                        new Date(p.membership_expires_at).toLocaleDateString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                        }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {(president || user?.roles.includes('vp')) &&
                  user?.id !== p.id &&
                  !p.applicant &&
                  p.status === 'active' && (
                    <>
                      <Button
                        variant="secondary"
                        aria-expanded={accessId === p.id}
                        onClick={() => setAccessId(accessId === p.id ? undefined : p.id)}
                      >
                        Roles and access
                      </Button>
                      {accessId === p.id && <PersonAccess person={p} />}
                    </>
                  )}
                {president && user?.id !== p.id && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setMessage('');
                        setEditor({ kind: 'edit', account: p });
                      }}
                    >
                      Edit details
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setMessage('');
                        setEditor({ kind: 'password', account: p });
                      }}
                    >
                      Change password
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-danger"
                      onClick={() => {
                        setMessage('');
                        setEditor({ kind: 'erase', account: p });
                      }}
                    >
                      Delete account
                    </Button>
                  </div>
                )}
                {user?.id !== p.id && !p.applicant && ['active', 'inactive'].includes(p.status) && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setMessage('');
                      setTarget(p);
                    }}
                  >
                    {p.status === 'active' ? 'Suspend account' : 'Restore access'}
                  </Button>
                )}
              </Card>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            {page}
            <Button disabled={page >= data.meta.total_pages} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </div>
          {user?.roles.includes('vp') && (
            <Card>
              <details>
                <summary className="cursor-pointer font-semibold">
                  Emergency presidential handover
                </summary>
                <p className="my-3">
                  Search the directory above to narrow the list of successors. Only active members
                  are eligible.
                </p>
                <Transfer
                  emergency
                  people={data.data.filter((p) => p.id !== user.id && p.status === 'active')}
                />
              </details>
            </Card>
          )}
        </>
      )}
    </>
  );
}

function MemberExport() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function download() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch('/api/users/directory/members.csv', {
        cache: 'no-store',
        redirect: 'error',
      });
      if (!response.ok || !response.headers.get('content-type')?.startsWith('text/csv'))
        throw new Error();
      const file = await response.blob();
      if (!file.size) throw new Error();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'members.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-2">
      <Button variant="secondary" isLoading={busy} onClick={download}>
        Export all members (CSV)
      </Button>
      {failed && <Notice error>Could not download the member list. Try again.</Notice>}
    </div>
  );
}
