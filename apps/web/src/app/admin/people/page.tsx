'use client';
import { MotionDetails } from '@/components/ui/motion-controls';
import Link from 'next/link';
import { useState } from 'react';
import { PermissionCode } from '@csi/shared';
import { OperationsPage, useRecords } from '@/components/operations';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/field';
import { useAuth } from '@/components/auth-context';
import { apiClient } from '@/lib/api-client';
import { AccountEditor, type Account, type Editor } from './account-editor';
import { PersonAccess } from './person-access';
import { Transfer } from '../transfer';

export default function People() {
  return (
    <OperationsPage permission={PermissionCode.ROSTER_MANAGE} title="Manage accounts">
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
  const [busy, setBusy] = useState(false);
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
          <Button onClick={() => setEditor({ kind: 'create' })}>Create account</Button>
          <a
            className="inline-flex min-h-11 items-center font-semibold text-primary underline"
            download
            href="/api/users/directory/members.csv"
          >
            Export all members (CSV)
          </a>
          <Link className="text-sm font-semibold text-primary underline" href="/admin/settings">
            Manage appointments
          </Link>
          <Link className="text-sm font-semibold text-primary underline" href="/admin/payments">
            Membership expiry
          </Link>
          <span className="text-sm text-text-muted">
            Includes all member statuses. Excludes applicants and ignores search filters.
          </span>
        </div>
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
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      {feedback}
      <p role="status">{message}</p>
      {data && (
        <>
          <p className="text-sm text-text-muted">
            {data.meta.total} {search ? 'matching ' : ''}accounts
          </p>
          <div className="account-list grid gap-3">
            {data.data.map((p) => (
              <Card key={p.id} className="space-y-3">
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
                      onClick={() => setEditor({ kind: 'edit', account: p })}
                    >
                      Edit details
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setEditor({ kind: 'password', account: p })}
                    >
                      Change password
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-danger"
                      onClick={() => setEditor({ kind: 'erase', account: p })}
                    >
                      Delete account
                    </Button>
                  </div>
                )}
                {user?.id !== p.id && !p.applicant && ['active', 'inactive'].includes(p.status) && (
                  <MotionDetails>
                    <summary className="cursor-pointer font-semibold">
                      {p.status === 'active' ? 'Suspend account' : 'Restore access'}
                    </summary>
                    <form
                      className="mt-3 space-y-3"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        setBusy(true);
                        try {
                          await apiClient.patch('/users/' + p.id + '/status', {
                            status: p.status === 'active' ? 'inactive' : 'active',
                            reason: new FormData(form).get('reason'),
                          });
                          setMessage('Updated ' + p.name);
                          form.reset();
                          form.closest('details')?.removeAttribute('open');
                          reload();
                        } catch (e) {
                          setMessage(e instanceof Error ? e.message : 'Unable to update account');
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      <Input
                        name="reason"
                        id={'reason-' + p.id}
                        required
                        maxLength={255}
                        label="Reason for change"
                      />
                      <Button type="submit" disabled={busy}>
                        Confirm change
                      </Button>
                    </form>
                  </MotionDetails>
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
              <MotionDetails>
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
              </MotionDetails>
            </Card>
          )}
        </>
      )}
    </>
  );
}
