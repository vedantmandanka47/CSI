'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiClient, ApiError } from '@/lib/api-client';
import { AuthLayout } from '@/components/auth/auth-layout';
import { AuthInput } from '@/components/auth/auth-input';
import { AuthButton } from '@/components/auth/auth-button';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await apiClient.post<{ message: string; resetToken?: string }>(
        '/auth/forgot-password',
        { email },
      );
      setSubmitted(true);
      if (res.resetToken) {
        setResetToken(res.resetToken);
      }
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
      subheadline="Enter your GCET email and we will send a one-time reset link to get you back in."
      terminalSnippet="> auth.recover('gcet.ac.in')"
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
          <div className="space-y-5">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-success/15 text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <p className="text-base font-semibold text-text">Reset link sent</p>
              <p className="text-sm text-text-muted leading-relaxed">
                If an account exists for <strong className="font-medium text-text">{email}</strong>,
                check your inbox for instructions to set a new password.
              </p>
            </div>

            {resetToken && (
              <div className="space-y-2 rounded-md border-[1.5px] border-auth-border bg-surface p-4">
                <span className="block font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Dev reset token
                </span>
                <p className="break-all rounded bg-surface-raised p-2 font-mono text-xs text-text">
                  {resetToken}
                </p>
                <Link
                  href={`/reset-password?token=${resetToken}`}
                  className="inline-block pt-1 text-xs font-semibold text-primary underline hover:opacity-80"
                >
                  Continue to reset password &rarr;
                </Link>
              </div>
            )}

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
              label="GCET email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@gcet.ac.in"
            />

            <AuthButton type="submit" isLoading={submitting} loadingText="Sending reset link...">
              Send reset link
            </AuthButton>
          </form>
        )}

        <p className="border-t border-auth-border pt-5 text-sm text-text-muted">
          Remembered it?{' '}
          <Link
            href="/login"
            className="font-semibold text-auth-navy underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
