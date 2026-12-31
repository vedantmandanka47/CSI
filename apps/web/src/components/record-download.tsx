'use client';
import { useAction } from './operations';
import { Button } from './ui/button';

export function RecordDownload({ href, label }: { href: string; label: string }) {
  const action = useAction();
  async function download() {
    const response = await fetch(href, { cache: 'no-store', redirect: 'error' });
    const name = response.headers
      .get('content-disposition')
      ?.match(/^attachment; filename="([^"/]+)"$/i)?.[1];
    if (!response.ok || !name) throw Error('Download unavailable. Refresh and try again.');
    const file = await response.blob();
    if (!file.size) throw Error('Empty download. Please try again.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  return (
    <div className="min-w-0 space-y-2">
      <Button
        variant="secondary"
        isLoading={action.busy}
        loadingText="Downloading…"
        onClick={() => void action.run(download)}
      >
        {label}
      </Button>
      {action.feedback}
    </div>
  );
}
