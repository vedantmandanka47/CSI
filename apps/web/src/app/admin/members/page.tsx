'use client';
import { useState } from 'react';
import { type MemberApplicationDetail, PermissionCode } from '@csi/shared';
import { apiClient } from '@/lib/api-client';
import { OperationsPage, ActionDialog, useRecords } from '@/components/operations';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Select, Textarea } from '@/components/ui/field';
import { EmptyState, Notice } from '@/components/ui/feedback';
import { Pagination, TableRegion } from '@/components/ui/data-view';
import { useAuth } from '@/components/auth-context';

export default function Members() {
  return (
    <OperationsPage
      memberFeedback
      title="Membership applications"
      permission={PermissionCode.ROSTER_MANAGE}
    >
      <p>Manual validation for legacy accounts only. Review new applications under Payments.</p>
      <Applications />
    </OperationsPage>
  );
}

function Applications() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('pending');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [review, setReview] = useState<{ app: MemberApplicationDetail; approve: boolean }>();
  const query = new URLSearchParams({ page: String(page), per_page: '15', status });
  if (search.trim()) query.set('q', search.trim());
  const { data, feedback, reload } = useRecords<{
    data: MemberApplicationDetail[];
    meta: { total: number; total_pages: number };
  }>('/admin/members/applications?' + query, 200);
  return (
    <>
      <div className="action-shelf flex flex-wrap gap-3">
        <ButtonLink variant="secondary" href="/admin/payments">
          Payments
        </ButtonLink>
        <ButtonLink variant="secondary" href="/admin/people">
          Manage accounts
        </ButtonLink>
        {user?.roles.includes('president') && (
          <ButtonLink variant="secondary" href="/admin/settings">
            President settings
          </ButtonLink>
        )}
        {user?.permissions.includes(PermissionCode.DRIVE_TOGGLE) && (
          <ButtonLink variant="secondary" href="/admin/drives">
            Recruitment windows
          </ButtonLink>
        )}
      </div>
      <Card className="space-y-5">
        <div className="grid gap-4 rounded-xl bg-surface-low p-4 sm:grid-cols-[2fr_1fr]">
          <Input
            id="search"
            type="search"
            label="Name, email or enrollment number"
            value={search}
            maxLength={100}
            onChange={(e) => {
              setMessage('');
              setPage(1);
              setSearch(e.target.value);
            }}
          />
          <Select
            id="status"
            label="Status"
            value={status}
            onChange={(e) => {
              setMessage('');
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="pending">Pending review</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive or rejected</option>
            <option value="all">All records</option>
          </Select>
        </div>
        {message && <Notice>{message}</Notice>}
        {feedback}
        {data &&
          (!data.data.length ? (
            <EmptyState title="No matching applications" />
          ) : (
            <>
              <p role="status" className="text-sm text-text-muted">
                {data.meta.total} matching records
              </p>
              <TableRegion label="Membership applications">
                <table className="review-table w-full md:min-w-[760px] text-left text-sm">
                  <thead className="bg-surface-raised">
                    <tr>
                      {['Applicant', 'Enrollment', 'Branch and year', 'Status', 'Actions'].map(
                        (label) => (
                          <th scope="col" className="p-3" key={label}>
                            {label}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.data.map((app) => (
                      <tr key={app.id}>
                        <th scope="row" className="max-w-xs [overflow-wrap:anywhere] p-3">
                          {app.name}
                          <div className="font-normal text-text-muted">{app.email}</div>
                        </th>
                        <td className="p-3">
                          {app.enrollment_no || 'Not provided'}
                          <p>{app.is_on_roster ? 'On roster' : 'No roster match'}</p>
                        </td>
                        <td className="p-3">
                          {[app.branch, app.year && 'Year ' + app.year]
                            .filter(Boolean)
                            .join(' · ') || 'Not provided'}
                        </td>
                        <td className="p-3">
                          <Badge variant={app.status === 'active' ? 'success' : 'default'}>
                            {app.status}
                          </Badge>
                        </td>
                        <td className="p-3">
                          {app.status === 'pending' ? (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                onClick={() => {
                                  setMessage('');
                                  setReview({ app, approve: true });
                                }}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  setMessage('');
                                  setReview({ app, approve: false });
                                }}
                              >
                                Reject
                              </Button>
                            </div>
                          ) : (
                            'Reviewed'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableRegion>
              <Pagination
                page={page}
                totalPages={data.meta.total_pages}
                onChange={(next) => {
                  setMessage('');
                  setPage(next);
                }}
                disabled={false}
              />
            </>
          ))}
      </Card>
      {review && (
        <ActionDialog
          motion
          title={review.approve ? 'Approve membership' : 'Reject application'}
          confirm={review.approve ? 'Confirm approval' : 'Confirm rejection'}
          onDismiss={() => setReview(undefined)}
          onSubmit={async (form) => {
            const { app, approve } = review;
            await apiClient.post(
              '/admin/members/applications/' + app.id + (approve ? '/approve' : '/reject'),
              { reason: form.get('reason')?.toString().trim() || undefined },
            );
            setMessage(app.name + (approve ? ' approved.' : ' rejected.'));
            if (page > 1 && data?.data.length === 1 && status === 'pending') setPage(page - 1);
            else reload();
          }}
        >
          <p>
            {review.app.name} · {review.app.email}
          </p>
          {review.approve ? (
            <p>This activates the account and grants membership.</p>
          ) : (
            <Textarea
              name="reason"
              id="reason"
              label="Reason for rejection"
              hint="Optional. Record why this application is being rejected."
              optional
              maxLength={255}
            />
          )}
        </ActionDialog>
      )}
    </>
  );
}
