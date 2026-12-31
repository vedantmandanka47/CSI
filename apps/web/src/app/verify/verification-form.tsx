'use client';
import { apiClient } from '@/lib/api-client';
import { readFile } from '@/components/workspace/assets';
import { Badge } from '@/components/ui/badge';
import { Notice } from '@/components/ui/feedback';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { FileSearch, ScanLine } from 'lucide-react';
import { Field, Input } from '@/components/ui/field';
import { FilePicker } from '@/components/ui/file-picker';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';
import { verificationCode } from '@/lib/member-records';

export default function VerificationForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, navigate] = useTransition();
  return (
    <div className="public-feedback member-feedback verify-options mx-auto grid max-w-6xl gap-4 px-4 py-8 sm:px-7 lg:grid-cols-2">
      <SectionHeader
        as="h1"
        title="Verify a document"
        description="Upload the original signed PDF or enter a legacy document code."
      />
      <Detector />
      <Card>
        <ScanLine aria-hidden className="verify-mark" />
        <h2 className="mb-4 font-display text-xl font-bold">
          Legacy certificates and activity passports
        </h2>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (busy) return;
            const code = verificationCode(String(new FormData(e.currentTarget).get('code')));
            if (!code) {
              setError('Enter 16 letters or digits. The letter U is not used.');
              return;
            }
            navigate(() => router.push('/verify/' + code));
          }}
        >
          <Input
            name="code"
            readOnly={busy}
            id="verification-code-input"
            className="font-mono uppercase"
            label="Verification code"
            hint="Enter four groups of four characters. Spaces and hyphens are optional."
            autoComplete="off"
            spellCheck={false}
            maxLength={50}
            required
            error={error}
            onChange={() => setError('')}
          />
          <Button
            type="submit"
            size="lg"
            className="w-full"
            isLoading={busy}
            loadingText="Checking…"
          >
            Verify document
          </Button>
        </form>
      </Card>
    </div>
  );
}

function Detector() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'size' | 'retry'>();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [result, set] = useState('');
  function clear() {
    set('');
    setError(undefined);
  }
  async function check(file: File) {
    if (busy) return;
    clear();
    if (file.size > 10 * 1048576) {
      setError('size');
      return;
    }
    setBusy(true);
    try {
      const { status } = await apiClient.post<{ status: string }>('/awards/verify', {
        file: await readFile(file),
      });
      if (['valid', 'invalid', 'replaced', 'revoked', 'expired'].includes(status)) set(status);
      else setError('retry');
    } catch {
      setError('retry');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <FileSearch aria-hidden className="verify-mark" />
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const file = new FormData(e.currentTarget).get('pdf');
          if (file instanceof File) void check(file);
        }}
      >
        <Field id="pdf" label="Signed certificate PDF" required hint="PDF up to 10 MB">
          <FilePicker
            ready={ready}
            id="pdf"
            name="pdf"
            required
            accept="application/pdf"
            aria-describedby="pdf-hint"
            onChange={clear}
            disabled={busy}
          />
        </Field>
        <p className="text-sm">
          CSI checks the uploaded file without saving it. A screenshot or edited copy cannot be
          verified.
        </p>
        {error && (
          <Notice error>
            {error === 'size'
              ? 'Choose a PDF up to 10 MB.'
              : 'We couldn’t check this PDF. Retry or choose another file.'}
          </Notice>
        )}
        <Button
          type="submit"
          className="w-full"
          size="lg"
          disabled={!ready}
          isLoading={busy}
          loadingText="Checking…"
        >
          {error === 'retry' ? 'Retry · Verify PDF' : 'Verify PDF'}
        </Button>
        {result === 'valid' ? (
          <Notice>Valid CSI certificate</Notice>
        ) : (
          result && (
            <div role="status">
              <Badge variant="accent">
                {result === 'replaced'
                  ? 'Replaced — no longer valid'
                  : result === 'revoked'
                    ? 'Revoked'
                    : result === 'expired'
                      ? 'Expired'
                      : 'Invalid or modified PDF'}
              </Badge>
            </div>
          )
        )}
      </form>
    </Card>
  );
}
