'use client';
import { useState, useEffect } from 'react';
import { OperationsPage, useRecords } from '@/components/operations';
import { Input } from '@/components/ui/field';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
    <OperationsPage title="Event documents" workspace>
      <Files />
    </OperationsPage>
  );
}
function Files() {
  const [term, set] = useState('');
  const { data, feedback, reload } = useRecords<Item[]>('/documents');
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
        <Button variant="secondary" onClick={reload}>
          Refresh
        </Button>
      </div>
      {feedback}
      {rows?.length === 0 && <p>No matching files shared with you.</p>}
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
            <a
              className="block rounded-lg bg-surface-raised p-3 font-semibold text-primary underline"
              href={'/api/documents/' + i.id + '/download'}
            >
              Download {i.file.name}
            </a>
          </Card>
        ))}
      </div>
    </>
  );
}
