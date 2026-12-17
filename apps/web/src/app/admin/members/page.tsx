'use client';

import { Textarea } from '@/components/ui/field';
import { Pagination, FilterToolbar, TableRegion } from '@/components/ui/data-view';
import { SectionHeader } from '@/components/ui/section-header';
import { EmptyState, Notice } from '@/components/ui/feedback';
import { Dialog } from '@/components/ui/dialog';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth-context';
import { apiClient, ApiError } from '@/lib/api-client';
import { MemberApplicationDetail, RoleCode, PermissionCode } from '@csi/shared';
import {
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert,
  CalendarRange,
  ArrowRight,
} from 'lucide-react';

export default function AdminMembersPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [applications, setApplications] = useState<MemberApplicationDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Reject modal state
  const [rejectingUser, setRejectingUser] = useState<MemberApplicationDetail | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  const isExecutive =
    user &&
    (user.roles.includes(RoleCode.PRESIDENT) ||
      user.roles.includes(RoleCode.VP) ||
      user.roles.includes(RoleCode.ADMIN) ||
      user.permissions.includes(PermissionCode.ROSTER_MANAGE));

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        per_page: '15',
        status: statusFilter,
      });
      if (searchQuery.trim()) {
        queryParams.set('q', searchQuery.trim());
      }

      const response = await apiClient.get<{
        data: MemberApplicationDetail[];
        meta: { page: number; per_page: number; total: number; total_pages: number };
      }>(`/admin/members/applications?${queryParams.toString()}`);

      setApplications(response.data);
      setTotalPages(response.meta.total_pages);
      setTotalRecords(response.meta.total);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load membership applications.');
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, searchQuery]);

  useEffect(() => {
    if (isAuthenticated && isExecutive) {
      void fetchApplications();
    }
  }, [isAuthenticated, isExecutive, fetchApplications]);

  const handleApprove = async (appId: string) => {
    setActionLoading(appId);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await apiClient.post(`/admin/members/applications/${appId}/approve`, {});
      setSuccessMessage('Student application approved. Member status activated and role assigned.');
      void fetchApplications();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to approve application.');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!rejectingUser) return;
    setActionLoading(rejectingUser.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await apiClient.post(`/admin/members/applications/${rejectingUser.id}/reject`, {
        reason: rejectReason.trim() || undefined,
      });
      setSuccessMessage(`Application for ${rejectingUser.name} rejected.`);
      setRejectingUser(null);
      setRejectReason('');
      void fetchApplications();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to reject application.');
      }
    } finally {
      setActionLoading(null);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-4xl items-center justify-center px-4 py-12">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-text-muted">Loading executive verification system...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !isExecutive) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
        <div className="rounded-full bg-danger/10 p-4 ring-8 ring-danger/5">
          <ShieldAlert className="h-10 w-10 text-danger" />
        </div>
        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-text">
          Executive Roster Access Required
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          Only CSI GCET Branch Executives with roster management authority may review and verify student membership applications.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Return to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Quick Links */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <SectionHeader as="h1" title="Membership applications"
            description="Check applicant enrollment records against the GCET academic roster." />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/terms"
            className="inline-flex items-center gap-2 rounded-md border-[1.5px] border-border bg-surface px-4 py-2 text-xs font-semibold text-text transition-colors hover:bg-surface-raised"
          >
            <CalendarRange className="h-4 w-4 text-primary" />
            <span>Academic Terms & Rollover</span>
          </Link>
          <Link
            href="/admin/drives"
            className="inline-flex items-center gap-2 rounded-md border-[1.5px] border-border bg-surface px-4 py-2 text-xs font-semibold text-text transition-colors hover:bg-surface-raised"
          >
            <CalendarRange className="h-4 w-4 text-primary" />
            <span>Manage Drive Windows</span>
            <ArrowRight className="h-3.5 w-3.5 text-text-muted" />
          </Link>
        </div>
      </div>

      {errorMessage && !rejectingUser && <div className="mt-6"><Notice error>{errorMessage}</Notice></div>}
      {successMessage && <div className="mt-6"><Notice>{successMessage}</Notice></div>}

      <div className="mt-8">
        <FilterToolbar>
          {/* Status Filter Tabs */}
          <div className="inline-flex flex-wrap rounded-lg border-[1.5px] border-border bg-surface p-1">
            {[
              { id: 'pending', label: 'Pending Review' },
              { id: 'active', label: 'Active Members' },
              { id: 'inactive', label: 'Inactive / Rejected' },
              { id: 'all', label: 'All Records' },
            ].map((tab) => (
              <button
                key={tab.id}
                aria-pressed={statusFilter === tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-text-muted hover:bg-surface-raised hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search member applications by name, enrollment, or email"
              placeholder="Search name, enrollment, email..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-md border-[1.5px] border-control bg-surface py-1.5 pl-9 pr-3 text-xs text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </FilterToolbar>
      </div>

      {/* Table of Applications */}
      <div className="mt-6 overflow-hidden rounded-xl border-[1.5px] border-border bg-surface">
        {loading ? (
          <div role="status" className="my-16 flex flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-sm font-medium text-text-muted">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <EmptyState title="No applications found">
            <p className="mt-1 text-sm text-text-muted">
              {statusFilter === 'pending'
                ? 'No pending student applications awaiting review.'
                : 'No student records match the current filter criteria.'}
            </p>
          </EmptyState>
        ) : (
          <TableRegion label="Membership applications">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-raised font-mono text-xs uppercase tracking-wider text-text-muted">
                <tr>
                  <th className="px-6 py-3.5">Student / Contact</th>
                  <th className="px-6 py-3.5">Enrollment No</th>
                  <th className="px-6 py-3.5">Roster Status</th>
                  <th className="px-6 py-3.5">Branch / Year</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {applications.map((app) => (
                  <tr key={app.id} className="transition-colors hover:bg-surface-raised/40">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-text">{app.name}</div>
                      <div className="text-xs text-text-muted">{app.email}</div>
                    </td>
                    <td className="px-6 py-4 font-mono font-medium text-primary">
                      {app.enrollment_no || '—'}
                    </td>
                    <td className="px-6 py-4">
                      {app.is_on_roster ? (
                        <span className="inline-flex items-center gap-1.5 rounded-pill bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Roster Verified</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-pill bg-highlight/20 px-2.5 py-1 text-xs font-semibold text-warning">
                          <AlertTriangle className="h-3 w-3" />
                          <span>Not On Roster</span>
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-text">
                      <div>{app.branch || 'General'}</div>
                      <div className="text-xs text-text-muted">Year {app.year || 1}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block rounded-pill px-2.5 py-0.5 text-xs font-semibold uppercase ${
                          app.status === 'active'
                            ? 'bg-success/10 text-success'
                            : app.status === 'pending'
                            ? 'bg-highlight/20 text-warning'
                            : 'bg-surface-raised text-text-muted'
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {app.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void handleApprove(app.id)}
                            disabled={actionLoading === app.id}
                            className="inline-flex items-center gap-1 rounded-md bg-success px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMessage(null);
                              setRejectingUser(app);
                              setRejectReason('');
                            }}
                            disabled={actionLoading === app.id}
                            className="inline-flex items-center gap-1 rounded-md border border-danger/30 bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-danger/20 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className="font-mono text-xs text-text-muted">Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableRegion>
        )}

        {/* Pagination Footer */}
        {totalRecords > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-raised px-4 py-3">
            <span className="text-xs text-text-muted">
              Showing {applications.length} of {totalRecords} records
            </span>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} disabled={loading} />
          </div>
        )}
      </div>

      {/* Reject Modal Dialog */}
      {rejectingUser && (
        <Dialog label="Reject membership application" className="max-w-md" onDismiss={() => setRejectingUser(null)} busy={actionLoading === rejectingUser.id}>
            <div className="flex items-center gap-3 text-danger">
              <AlertTriangle className="h-6 w-6 flex-shrink-0" />
              <h3 className="font-display text-base font-bold text-text">
                Reject Membership Application
              </h3>
            </div>
            <p className="mt-2 text-xs text-text-muted">
              Rejecting applicant <span className="font-semibold text-text">{rejectingUser.name}</span> (
              {rejectingUser.enrollment_no || 'No Enrollment'}). This will mark their profile as inactive and log an audit record.
            </p>

            {errorMessage && <Notice error>{errorMessage}</Notice>}
            <div className="mt-4">
              <Textarea id="rejectReason" label="Rejection reason" optional
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Enrollment number does not match GCET academic roster records..."
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={actionLoading === rejectingUser.id}
                onClick={() => setRejectingUser(null)}
                className="rounded-md border-[1.5px] border-border px-4 py-1.5 text-xs font-medium text-text hover:bg-surface-raised"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleReject()}
                disabled={actionLoading === rejectingUser.id}
                className="rounded-md bg-danger px-4 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {actionLoading === rejectingUser.id ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
        </Dialog>
      )}
    </div>
  );
}
