'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/field';
import { Notice, EmptyState } from '@/components/ui/feedback';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SectionHeader } from '@/components/ui/section-header';
import { ActionDialog, useRecords } from '@/components/operations';
import { type WorkspaceRights, options } from '@/lib/workspace';
import { apiClient } from '@/lib/api-client';
import { type AssetListResponse, type AssetResponse, ALL_ASSET_CATEGORIES } from '@csi/shared';
export function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}
type Review = { asset: AssetResponse; action: 'approved' | 'rejected' | 'delete' };
export function Assets({ path, rights }: { path: string; rights: WorkspaceRights }) {
  const url = path + '/assets';
  const { data, feedback, reload } = useRecords<AssetListResponse>(url);
  const [dialog, setDialog] = useState<'upload' | Review>();
  const [message, setMessage] = useState('');
  const title = !dialog
    ? ''
    : dialog === 'upload'
      ? 'Upload asset'
      : dialog.action === 'delete'
        ? 'Delete asset'
        : dialog.action === 'approved'
          ? dialog.asset.status === 'draft'
            ? 'Send to leadership'
            : 'Approve asset'
          : 'Reject asset';
  return (
    <>
      <SectionHeader title="Media assets" />
      {path.endsWith('/motion') ? (
        <Notice>Use Submissions to upload event photos and videos with an expiry deadline.</Notice>
      ) : (
        rights.upload && <Button onClick={() => setDialog('upload')}>Upload asset</Button>
      )}
      {feedback}
      {message && <Notice>{message}</Notice>}
      {data && !data.assets.length && <EmptyState title="No assets yet" />}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.assets.map((asset) => (
          <Card key={asset.id} className="min-w-0 space-y-3 break-words">
            <Badge variant={asset.status === 'approved' ? 'success' : 'default'}>
              {asset.status.replaceAll('_', ' ')}
            </Badge>
            <h3 className="font-display text-xl font-bold">{asset.title}</h3>
            <p className="text-sm text-text-muted">
              {asset.category.replaceAll('_', ' ')} · {asset.fileName} ·{' '}
              {Math.ceil(asset.fileSizeBytes / 1024)} KB
            </p>
            {asset.uploadedBy && <p>Uploaded by {asset.uploadedBy.fullName}</p>}
            {asset.reviewNotes && <p>{asset.reviewNotes}</p>}
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={'/api' + url + '/' + asset.id + '/download'}
                download
                className="md-action rounded-pill px-4 py-3 bg-surface-raised text-sm font-semibold text-primary"
              >
                Download
              </a>
              {(asset.status === 'draft'
                ? rights.head
                : asset.status === 'under_review' && rights.lead) && (
                <>
                  <Button size="sm" onClick={() => setDialog({ asset, action: 'approved' })}>
                    {asset.status === 'draft' ? 'Send to leadership' : 'Approve'}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setDialog({ asset, action: 'rejected' })}
                  >
                    Reject
                  </Button>
                </>
              )}
              {asset.status === 'draft' && rights.canDelete(asset.uploadedById) && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setDialog({ asset, action: 'delete' })}
                >
                  Delete
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
      {dialog && (
        <ActionDialog
          motion
          title={title}
          confirm={title}
          onDismiss={() => setDialog(undefined)}
          onSubmit={async (form) => {
            if (dialog === 'upload') {
              const file = form.get('file');
              if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024)
                throw new Error('Choose a non-empty file up to 10 MB.');
              await apiClient.post(url, {
                title: form.get('title'),
                category: form.get('category'),
                fileName: file.name,
                fileBase64: await readFile(file),
              });
              setMessage('Asset uploaded.');
            } else if (dialog.action === 'delete') {
              await apiClient.delete(url + '/' + dialog.asset.id);
              setMessage('Asset deleted.');
            } else {
              await apiClient.post(url + '/' + dialog.asset.id + '/review', {
                status: dialog.action,
                reviewNotes: form.get('notes'),
              });
              setMessage('Asset ' + dialog.action + '.');
            }
            reload();
          }}
        >
          {dialog === 'upload' ? (
            <>
              <Input label="Title" id="title" name="title" required minLength={3} maxLength={255} />
              <Select id="category" name="category" label="Category">
                {options(ALL_ASSET_CATEGORIES).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
              <Input
                type="file"
                id="file"
                name="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.svg,.txt,.md,.markdown,.json"
                label="File"
                hint="Image, PDF, text, Markdown or JSON up to 10 MB"
                required
              />
            </>
          ) : (
            <>
              <p>
                {dialog.asset.title} · {dialog.asset.fileName}
              </p>
              {dialog.action !== 'delete' && (
                <Textarea name="notes" id="notes" label="Review notes" optional maxLength={2000} />
              )}
            </>
          )}
        </ActionDialog>
      )}
    </>
  );
}
