'use client';
import { apiClient } from '@/lib/api-client';
import { readFile } from '@/components/workspace/assets';
import { useAction } from '@/components/operations';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { FileCheck2, ScanLine } from 'lucide-react';
import { Field, Input } from '@/components/ui/field';
import { FilePicker } from '@/components/ui/file-picker';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';
import { verificationCode } from '@/lib/member-records';

export default function VerificationForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="verify-options mx-auto grid max-w-6xl gap-4 px-4 py-8 sm:px-7 lg:grid-cols-2">
      <SectionHeader
        as="h1"
        monoLabel="Public verification"
        title="Verify a document"
        description="Upload the original signed PDF or enter a legacy document code."
      />
      <Detector />
      <Card>
        <ScanLine aria-hidden className="verify-mark" />
        <h2 className="mb-4 font-display text-xl font-bold">Legacy certificates and activity passports</h2>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            const code = verificationCode(String(new FormData(e.currentTarget).get('code')));
            if (!code) {
              setError('Enter 16 letters or digits. The letter U is not used.');
              return;
            }
            setBusy(true);
            router.push('/verify/' + code);
          }}
        >
          <Input
            name="code"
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
  const { busy, run, feedback } = useAction();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [result, set] = useState('');
  return (
    <Card>
      <FileCheck2 aria-hidden className="verify-mark" />
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          set('');
          const file = new FormData(e.currentTarget).get('pdf') as File;
          void run(async () => {
            if (file.size > 10 * 1048576) throw Error('Choose a PDF up to 10 MB.');
            const { status } = await apiClient.post<{ status: string }>('/awards/verify', {
              file: await readFile(file),
            });
            set(status);
          });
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
            onChange={() => set('')}
            disabled={busy}
          />
        </Field>
        <p className="text-sm">
          CSI checks the uploaded file without saving it. A screenshot or edited copy cannot be
          verified.
        </p>
        <Button type="submit" disabled={!ready || busy}>
          {busy ? 'Checking…' : 'Verify PDF'}
        </Button>
        {feedback}
        {result && (
          <p role="status" className="font-bold">
            {result === 'valid'
              ? 'Valid CSI certificate'
              : result === 'replaced'
                ? 'Replaced — no longer valid'
                : result === 'revoked'
                  ? 'Revoked'
                  : 'Invalid or modified PDF'}
          </p>
        )}
      </form>
    </Card>
  );
}
