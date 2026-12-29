'use client';
import { MotionInput } from '@/components/ui/motion-controls';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiClient, ApiError } from '@/lib/api-client';
import { AuthLayout } from '@/components/auth/auth-layout';
import { AuthInput } from '@/components/auth/auth-input';
import { AuthButton } from '@/components/auth/auth-button';

export default function ForgotPasswordPage() {
  const [useBackup, setUseBackup] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      await apiClient.post('/auth/forgot-password', { email, use_backup: useBackup });
      setSubmitted(true);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Failed to process request. Please try again later.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      headline="Locked out? Happens."
      subheadline="Enter your email and we will send a one-time reset link to get you back in."
      scene="recover"
    >
      <div className="space-y-6 text-left">
        <div className="space-y-1.5">
          <h1 className="font-auth-display text-3xl sm:text-4xl font-bold tracking-tight text-text">
            Reset your password
          </h1>
          <p className="text-sm text-text-muted">
            We&apos;ll send password reset instructions to your registered email.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border-[1.5px] border-danger/40 bg-danger/10 p-3.5 text-xs font-medium text-danger leading-relaxed"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {submitted ? (
          <div role="status" className="space-y-5">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-success/15 text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <p className="text-base font-semibold text-text">Check your inbox</p>
              <p className="text-sm text-text-muted leading-relaxed">
                If an account exists for <strong className="font-medium text-text">{email}</strong>,
                check your inbox for instructions to set a new password.
              </p>
            </div>

            <AuthButton type="button" onClick={() => setSubmitted(false)}>
              Try again
            </AuthButton>

            <div className="pt-1">
              <Link
                href="/login"
                className="inline-flex h-12 w-full items-center justify-center rounded-md border-[1.5px] border-auth-border bg-surface px-5 text-sm font-semibold text-text hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Back to sign in
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <AuthInput
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              label="Primary email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />

            <label className="flex items-center gap-2 text-sm">
              <MotionInput
                type="checkbox"
                checked={useBackup}
                onChange={(e) => setUseBackup(e.target.checked)}
              />
              Send the link to my verified backup email
            </label>
            <AuthButton type="submit" isLoading={submitting} loadingText="Sending reset link...">
              Send reset link
            </AuthButton>
          </form>
        )}

        <p className="border-t border-auth-border pt-5 text-sm text-text-muted">
          Remembered it?{' '}
          <Link
            href="/login"
            className="font-semibold text-primary underline underline-offset-4 hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
