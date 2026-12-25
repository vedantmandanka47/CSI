'use client';
import { apiClient } from '@/lib/api-client';
import { readFile } from '@/components/workspace/assets';
import { useAction } from '@/components/operations';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';
import { verificationCode } from '@/lib/member-records';

export default function VerificationForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-12">
      <SectionHeader
        as="h1"
        monoLabel="Public verification"
        title="Verify a document"
        description="Upload the original signed PDF or enter a legacy document code."
      />
      <Detector />
      <Card>
        <h2 className="mb-4 font-bold">Legacy certificates and activity passports</h2>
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
  const [result, set] = useState('');
  return (
    <Card>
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
        <Input
          id="pdf"
          label="Signed certificate PDF"
          type="file"
          name="pdf"
          accept="application/pdf"
          required
          onChange={() => set('')}
          disabled={busy}
        />
        <p className="text-sm">
          CSI checks the uploaded file without saving it. A screenshot or edited copy cannot be
          verified.
        </p>
        <Button type="submit" disabled={busy}>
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
