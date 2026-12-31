'use client';
import { useState, useEffect } from 'react';
import { OperationsPage, useRecords } from '@/components/operations';
import { Input } from '@/components/ui/field';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/feedback';
type Item = {
  id: string;
  title: string;
  number: number;
  category: string;
  event: { title: string; startsAt: string };
  file: { name: string; expiresAt: string | null };
};
export default function Documents() {
  return (
    <OperationsPage title="Event documents" memberFeedback workspace>
      <Files />
    </OperationsPage>
  );
}
function Files() {
  const [term, set] = useState('');
  const { data, feedback, reload, error } = useRecords<Item[]>('/documents');
  useEffect(() => {
    const times =
      data?.flatMap((i) => (i.file.expiresAt ? [Date.parse(i.file.expiresAt)] : [])) ?? [];
    if (!times.length) return;
    const timer = setTimeout(reload, Math.max(1000, Math.min(...times) - Date.now()));
    return () => clearTimeout(timer);
  }, [data, reload]);
  const rows = data?.filter((i) =>
    [i.event.title, i.category, i.title]
      .join(' ')
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  return (
    <>
      <p>Download approved files for your work. Save official records to CSI Drive manually.</p>
      <div className="document-find flex flex-wrap items-end gap-3 rounded-xl bg-surface p-5">
        <Input
          id="search"
          label="Search event, file title or type"
          value={term}
          onChange={(e) => set(e.target.value)}
        />
        <Button variant="secondary" isLoading={!data && !error} onClick={reload}>
          Refresh
        </Button>
      </div>
      {feedback}
      {rows && (
        <p role="status">
          {rows.length ? 'Files shown: ' + rows.length : 'No matching files shared with you.'}
        </p>
      )}
      <div className="workspace-directory grid gap-3">
        {rows?.map((i) => (
          <Card key={i.id} className="space-y-2 break-words">
            <p className="text-sm">
              {i.event.title} · {new Date(i.event.startsAt).toLocaleDateString()}
            </p>
            <h2 className="font-bold">{i.title}</h2>
            <p>
              {i.category} · Version {i.number}
            </p>
            {i.file.expiresAt && (
              <p className="font-semibold">
                Download before {new Date(i.file.expiresAt).toLocaleString()}. This media will be
                deleted.
              </p>
            )}
            <Download item={i} />
          </Card>
        ))}
      </div>
    </>
  );
}

function Download({ item }: { item: Item }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function download() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch('/api/documents/' + item.id + '/download', {
        cache: 'no-store',
        redirect: 'error',
      });
      if (!response.ok || !response.headers.get('content-disposition')?.startsWith('attachment'))
        throw new Error();
      const blob = await response.blob();
      if (!blob.size) throw new Error();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = item.file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        variant="secondary"
        className="max-w-full whitespace-normal [overflow-wrap:anywhere]"
        isLoading={busy}
        disabled={busy}
        onClick={download}
      >
        Download {item.file.name}
      </Button>
      {failed && <Notice error>Download unavailable. Refresh the list or try again.</Notice>}
    </>
  );
}
