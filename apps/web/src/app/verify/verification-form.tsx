'use client';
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
        description="Check a CSI GCET certificate or activity passport using the code printed on it."
      />
      <Card>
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
