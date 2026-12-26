'use client';
import { useState } from 'react';
import { PermissionCode } from '@csi/shared';
import { OperationsPage, useRecords } from '@/components/operations';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/field';
import { useAuth } from '@/components/auth-context';
import { apiClient } from '@/lib/api-client';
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
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, feedback, reload } = useRecords<{
    data: { id: string; name: string; email: string; status: string }[];
    meta: { total_pages: number };
  }>('/users?' + new URLSearchParams({ page: String(page), per_page: '25', q: search }), 200);
  return (
    <>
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
          <div className="space-y-3">
            {data.data.map((p) => (
              <Card key={p.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{p.name}</h2>
                    <p className="break-all text-sm">{p.email}</p>
                  </div>
                  <span>{p.status}</span>
                </div>
                {user?.id !== p.id && ['active', 'inactive'].includes(p.status) && (
                  <details>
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
                  </details>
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
