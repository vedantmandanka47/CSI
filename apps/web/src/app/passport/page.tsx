'use client';
import { useState } from 'react';
import { StudentPassportResponseSchema, type StudentPassportResponse } from '@csi/shared';
import { MemberPage, MemberStats } from '@/components/member/member-page';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/field';
import { EmptyState, Notice } from '@/components/ui/feedback';
import { SectionHeader } from '@/components/ui/section-header';
import { apiClient, ensureCsrfToken } from '@/lib/api-client';
import { memberDate } from '@/lib/member-records';

async function loadPassport(signal: AbortSignal) {
  return StudentPassportResponseSchema.parse(
    await apiClient.get('/me/passport', { signal, cache: 'no-store' }),
  );
}

function Passport({ record, reload }: { record: StudentPassportResponse; reload: () => void }) {
  const { student, activities, latestPassport: latest, summary } = record;
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState('');
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  const [shareFile, setShareFile] = useState<File>();
  const filtered = activities.filter((a) => !filter || filter === a.type || filter === a.category);
  async function download(path: string, name: string, generate = false) {
    if (busy) return;
    setTarget(path);
    setBusy(path);
    setError('');
    setShareFile(undefined);
    try {
      const token = generate ? await ensureCsrfToken() : null;
      if (generate && !token) throw new Error();
      const res = await fetch('/api/' + path, {
        method: generate ? 'POST' : 'GET',
        headers: token ? { 'X-CSRF-Token': token } : {},
        cache: 'no-store',
      });
      if (!res.ok || !res.headers.get('content-type')?.includes('application/pdf'))
        throw new Error();
      const file = new File([await res.blob()], name, { type: 'application/pdf' });
      if (!file.size) throw new Error();
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      if (generate) reload();
      else if (navigator.canShare?.({ files: [file] })) setShareFile(file);
    } catch {
      setError('The PDF is unavailable. Check your connection and try again.');
    } finally {
      setBusy('');
    }
  }
  async function share() {
    if (!shareFile) return;
    try {
      await navigator.share({ files: [shareFile] });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        setError('Sharing failed. You can share the downloaded PDF manually.');
    }
  }
  const feedback = (active: boolean) =>
    active &&
    (error ? (
      <Notice error>{error}</Notice>
    ) : shareFile ? (
      <Button onClick={share}>Share {shareFile.name}</Button>
    ) : null);
  return (
    <>
      <Card className="member-profile space-y-4 break-words">
        <h2 className="font-display text-2xl font-bold">{student.name}</h2>
        {latest && (
          <p className="text-sm text-text-muted">
            {latest.passportNumber} · {latest.status} · {memberDate(latest.generatedAt)}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            disabled={!!busy}
            isLoading={busy === 'me/passport/export'}
            onClick={() => download('me/passport/export', 'activity-passport.pdf', true)}
          >
            Generate new PDF
          </Button>
          {latest?.hasFile && latest.status === 'active' && (
            <Button
              variant="secondary"
              disabled={!!busy}
              isLoading={busy === 'me/passport/download'}
              onClick={() => download('me/passport/download', 'activity-passport.pdf')}
            >
              Download latest PDF
            </Button>
          )}
        </div>
        {feedback(target.startsWith('me/'))}
        <p className="text-sm text-text-muted">
          Generating a new passport replaces your previous version. Review personal details before
          sharing any PDF. Recipients can verify it using the printed code.
        </p>
        <ButtonLink variant="secondary" href="/verify">
          Verify a document
        </ButtonLink>
      </Card>
      <MemberStats
        values={{
          Events: summary.eventsAttended,
          Certificates: summary.certificatesEarned,
          'Committee terms': summary.committeeTenures,
          Activities: summary.totalActivities,
        }}
      />
      <SectionHeader title="Activity history" />
      <Select
        id="activity-filter"
        label="Filter activities"
        disabled={!!busy}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      >
        <option value="">All activities</option>
        {[...new Set(activities.flatMap((a) => [a.type, a.category]))].map((value) => (
          <option key={value} value={value}>
            {value.replaceAll('_', ' ')}
          </option>
        ))}
      </Select>
      <p role="status" className="text-sm text-text-muted">
        Showing {filtered.length} of {activities.length} activities
      </p>
      {!filtered.length && (
        <EmptyState title="No activities yet">
          <ButtonLink href="/events">Browse events</ButtonLink>
        </EmptyState>
      )}
      <div className="passport-history grid gap-4 sm:grid-cols-2">
        {filtered.map((a) => {
          const path = 'certificates/' + encodeURIComponent(a.id.slice(5)) + '/download';
          return (
            <Card key={a.id} className="min-w-0 space-y-3 break-words">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant={a.verificationStatus === 'verified' ? 'success' : 'default'}>
                  {a.verificationStatus}
                </Badge>
                <time className="text-sm text-text-muted">{memberDate(a.date)}</time>
              </div>
              <h3 className="font-display text-xl font-semibold">{a.title}</h3>
              <p className="text-sm text-text-muted">{a.details || a.category}</p>
              {a.type === 'certificate' &&
                (a.certificateFileAvailable && a.id.startsWith('cert-') ? (
                  <Button
                    variant="secondary"
                    disabled={!!busy}
                    isLoading={busy === path}
                    onClick={() => download(path, 'certificate.pdf')}
                  >
                    Download certificate
                  </Button>
                ) : (
                  <p className="text-sm">PDF unavailable</p>
                ))}
              {feedback(target === path)}
            </Card>
          );
        })}
      </div>
    </>
  );
}
export default function PassportPage() {
  return (
    <MemberPage retainContent title="Activity passport" load={loadPassport}>
      {(record, reload) => <Passport record={record} reload={reload} />}
    </MemberPage>
  );
}
