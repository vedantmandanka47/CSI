'use client';

import React from 'react';
import type { AssetResponse } from '@csi/shared';
import { Upload, Download, Trash2 } from 'lucide-react';

interface WorkspaceAssetsTabProps {
  committeeCode: string;
  assets: AssetResponse[];
  isLeadOrExecutive: boolean;
  showNewAssetForm: boolean;
  setShowNewAssetForm: (val: boolean) => void;
  assetTitle: string;
  setAssetTitle: (val: string) => void;
  assetCategory: string;
  setAssetCategory: (val: string) => void;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUploadAsset: (e: React.FormEvent) => Promise<void>;
  onReviewAsset: (assetId: string, decision: 'approved' | 'rejected') => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
}

export function WorkspaceAssetsTab({
  committeeCode,
  assets,
  isLeadOrExecutive,
  showNewAssetForm,
  setShowNewAssetForm,
  assetTitle,
  setAssetTitle,
  assetCategory,
  setAssetCategory,
  onFileSelect,
  onUploadAsset,
  onReviewAsset,
  onDeleteAsset,
}: WorkspaceAssetsTabProps) {
  return (
    <div className="mt-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-text">Media Asset Pipeline</h2>
          <p className="text-xs text-text-muted">Submit and review promotional posters, banners, and copy</p>
        </div>
        <button
          onClick={() => setShowNewAssetForm(!showNewAssetForm)}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90"
        >
          <Upload className="h-4 w-4" />
          Upload Asset
        </button>
      </div>

      {showNewAssetForm && (
        <form onSubmit={onUploadAsset} className="rounded-lg border border-border bg-surface p-6 shadow-sm space-y-4">
          <h3 className="font-display text-md font-bold text-text">Upload Media Asset</h3>
          <div>
            <label className="block text-xs font-semibold text-text mb-1">Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Annual Symposium Poster"
              value={assetTitle}
              onChange={(e) => setAssetTitle(e.target.value)}
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text mb-1">Category</label>
              <select
                value={assetCategory}
                onChange={(e) => setAssetCategory(e.target.value)}
                className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none"
              >
                <option value="poster">Poster</option>
                <option value="banner">Banner</option>
                <option value="copy">Promotional Copy</option>
                <option value="video_clip">Video Clip</option>
                <option value="document">Document / PDF</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text mb-1">File (PNG, JPEG, PDF, WEBP, MD)</label>
              <input
                type="file"
                required
                onChange={onFileSelect}
                className="w-full text-xs text-text file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-surface-raised file:text-primary hover:file:opacity-80"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Submit to Pipeline
            </button>
            <button
              type="button"
              onClick={() => setShowNewAssetForm(false)}
              className="rounded-md border border-border bg-surface px-4 py-2 text-xs font-medium text-text hover:bg-surface-raised"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {assets.map((a) => (
          <div key={a.id} className="rounded-lg border border-border bg-surface p-5 shadow-sm space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-pill bg-surface-raised px-2.5 py-0.5 text-[10px] font-semibold text-primary uppercase">
                  {a.category}
                </span>
                <span className={`rounded-pill px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                  a.status === 'approved'
                    ? 'bg-success/10 text-success'
                    : a.status === 'rejected'
                    ? 'bg-danger/10 text-danger'
                    : 'bg-primary/10 text-primary'
                }`}>
                  {a.status}
                </span>
              </div>
              <h3 className="font-display text-md font-bold text-text mt-2">{a.title}</h3>
              <p className="text-xs text-text-muted mt-0.5 font-mono truncate">{a.fileName}</p>
              <p className="text-[11px] text-text-muted mt-1">
                {(a.fileSizeBytes / 1024).toFixed(1)} KB | Uploaded by {a.uploadedBy?.fullName}
              </p>
              {a.reviewNotes && (
                <p className="mt-2 text-xs italic text-text-muted bg-canvas p-2 rounded border border-border">
                  &quot;{a.reviewNotes}&quot;
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
              <a
                href={`/api/workspaces/${committeeCode}/assets/${a.id}/download`}
                className="flex items-center gap-1.5 rounded-md bg-surface-raised px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-raised/80"
              >
                <Download className="h-3.5 w-3.5 text-primary" />
                Download
              </a>

              {isLeadOrExecutive && a.status !== 'approved' && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => void onReviewAsset(a.id, 'approved')}
                    className="rounded-md bg-success/10 px-2.5 py-1.5 text-xs font-semibold text-success hover:bg-success/20"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => void onReviewAsset(a.id, 'rejected')}
                    className="rounded-md bg-danger/10 px-2.5 py-1.5 text-xs font-semibold text-danger hover:bg-danger/20"
                  >
                    Reject
                  </button>
                </div>
              )}

              <button
                onClick={() => void onDeleteAsset(a.id)}
                className="p-1.5 text-text-muted hover:text-accent"
                title="Delete asset"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {assets.length === 0 && (
          <div className="col-span-full rounded-lg border border-border bg-surface p-8 text-center text-sm text-text-muted">
            No media assets in the pipeline. Click Upload Asset to submit creative assets.
          </div>
        )}
      </div>
    </div>
  );
}
