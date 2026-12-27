'use client';
import { useEffect, useState } from 'react';
import {
  PublicCertificateVerificationResponseSchema,
  PublicPassportVerificationResponseSchema,
} from '@csi/shared';
import { apiClient, ApiError } from '@/lib/api-client';
import { memberDate, verificationCode } from '@/lib/member-records';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice, RetryPanel } from '@/components/ui/feedback';
import { SectionHeader } from '@/components/ui/section-header';

const problems = {
  invalid: 'Invalid code. Check the 16 characters on the document.',
  not_found: 'No document matches this code.',
  revoked: 'This document has been revoked.',
  integrity_mismatch: 'This document failed the integrity check.',
};

function parseResponse(value: unknown, passport: boolean) {
  if (
    passport ||
    (value &&
      typeof value === 'object' &&
      'credentialType' in value &&
      value.credentialType === 'passport')
  ) {
    return PublicPassportVerificationResponseSchema.parse(value);
  }
  return PublicCertificateVerificationResponseSchema.parse(value);
}
type Result = ReturnType<typeof parseResponse>;
function Details({ result }: { result: Result }) {
  if (result.status !== 'valid')
    return (
      <Notice error>
        {result.status === 'revoked' && 'credentialType' in result && result.message
          ? result.message
          : problems[result.status]}
        {result.status === 'revoked' &&
          result.revokedAt &&
          ' Revoked on ' + memberDate(result.revokedAt) + '.'}
      </Notice>
    );
  if (!result.isAuthentic) return <Notice error>Authenticity could not be confirmed.</Notice>;
  const rows =
    'credentialType' in result
      ? {
          Student: result.studentName,
          'Passport number': result.passportNumber,
          Generated: result.generatedAt && memberDate(result.generatedAt),
          'Events attended': result.summaryCounts?.eventsAttended,
          Certificates: result.summaryCounts?.certificatesEarned,
          'Committee terms': result.summaryCounts?.committeeTenures,
        }
      : {
          Recipient: result.recipientName,
          'Certificate number': result.certificateNumber,
          Type: result.certificateType,
          Event: result.eventName,
          Issued:
            result.issueDate || result.issuedAt
              ? memberDate(result.issueDate || result.issuedAt || '')
              : undefined,
        };
  return (
    <Card className="space-y-4">
      <Notice>
        {'credentialType' in result ? 'Activity passport verified' : 'Certificate verified'}
      </Notice>
      {'credentialType' in result && result.message && (
        <p className="text-sm text-text-muted">{result.message}</p>
      )}
      <dl className="divide-y divide-border">
        {Object.entries({ ...rows, Issuer: result.issuingInstitution }).map(
          ([label, value]) =>
            value != null && (
              <div key={label} className="grid gap-2 rounded-md bg-surface-low px-4 py-3 sm:grid-cols-[2fr_3fr]">
                <dt className="text-sm text-text-muted">{label}</dt>
                <dd className="break-words font-semibold">{value}</dd>
              </div>
            ),
        )}
      </dl>
    </Card>
  );
}
export function VerificationResult({ raw, passport = false }: { raw: string; passport?: boolean }) {
  const code = verificationCode(raw);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!code) return;
    const controller = new AbortController();
    const { signal } = controller;
    apiClient
      .get((passport ? '/passports/verify/' : '/verify/') + code, { signal, cache: 'no-store' })
      .then((value) => {
        if (!signal.aborted) setResult(parseResponse(value, passport));
      })
      .catch((err) => {
        if (!signal.aborted)
          setError(
            err instanceof ApiError && err.status === 429
              ? 'Too many requests. Wait a moment before retrying.'
              : 'Verification is temporarily unavailable. Please try again.',
          );
      });
    return () => controller.abort();
  }, [code, passport, attempt]);
  return (
    <div className="verification-record chapter-intro mx-auto max-w-3xl space-y-4 px-4 py-8">
      <SectionHeader as="h1" monoLabel="CSI GCET" title="Verification result" />
      {!code ? (
        <Notice error>{problems.invalid}</Notice>
      ) : error ? (
        <RetryPanel
          message={error}
          onRetry={() => {
            setError('');
            setAttempt((n) => n + 1);
          }}
        />
      ) : result ? (
        <Details result={result} />
      ) : (
        <p role="status">Checking document…</p>
      )}
      <ButtonLink href="/verify" variant="secondary">
        Check another code
      </ButtonLink>
    </div>
  );
}
