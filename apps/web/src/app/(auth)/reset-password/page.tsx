'use client';

import '@/styles/profile-motion.css';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useLinkToken } from '@/components/auth/use-link-token';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { apiClient, ApiError } from '@/lib/api-client';
import { AuthLayout } from '@/components/auth/auth-layout';
import { PasswordInput } from '@/components/auth/password-input';
import { PasswordSchema } from '@csi/shared';
import { PasswordChecklist } from '@/components/auth/password-checklist';
import { AuthButton } from '@/components/auth/auth-button';

function ResetPasswordContent() {
  const token = useLinkToken();
  return <ResetForm key={token} token={token} />;
}

function ResetForm({ token }: { token: string }) {
  const router = useRouter();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const isPasswordValid = PasswordSchema.safeParse(newPassword).success;
  const [mismatch, setMismatch] = useState(false);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => router.replace('/login'), 2500);
    return () => window.clearTimeout(timer);
  }, [router, success]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!token) {
      setErrorMsg('Missing or invalid reset token. Please request a new recovery link.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setMismatch(true);
      return;
    }

    if (!isPasswordValid) {
      setErrorMsg('Password does not satisfy all security requirements');
      return;
    }

    setSubmitting(true);

    try {
      await apiClient.post('/auth/reset-password', {
        token,
        new_password: newPassword,
      });

      setSuccess(true);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Failed to reset password. Token may be invalid or expired.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      headline="Pick a new password."
      subheadline="Choose a strong password you have not used elsewhere to secure your account."
      scene="reset"
    >
      <div className="space-y-6 text-left">
        <div className="space-y-1.5">
          <h1 className="font-auth-display text-3xl sm:text-4xl font-bold tracking-tight text-text">
            Set new password
          </h1>
          <p className="text-sm text-text-muted">
            {token
              ? 'Enter and confirm your replacement password below.'
              : 'This link is missing a reset token.'}
          </p>
        </div>

        {success ? (
          <div role="status" className="space-y-5">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-success/15 text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-semibold text-text">Password updated</p>
              <p className="text-sm text-text-muted leading-relaxed">
                Your password has been changed. Redirecting you to sign in...
              </p>
            </div>
            <Link
              href="/login"
              className="md-action inline-flex h-12 w-full items-center justify-center rounded-pill bg-auth-accent px-5 text-sm font-semibold text-auth-on-accent hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          token && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <PasswordInput
                id="newPassword"
                name="new_password"
                autoComplete="new-password"
                label="New password"
                required
                aria-describedby="password-rules"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setMismatch(false);
                }}
                placeholder="Min. 10 characters"
              />

              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                autoComplete="new-password"
                label="Confirm password"
                required
                value={confirmPassword}
                error={mismatch ? 'Passwords do not match' : undefined}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setMismatch(false);
                }}
                placeholder="Re-enter password"
              />

              <PasswordChecklist password={newPassword} />

              <AuthButton
                type="submit"
                disabled={!isPasswordValid}
                isLoading={submitting}
                loadingText="Updating password..."
              >
                Update password
              </AuthButton>
            </form>
          )
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border-[1.5px] border-danger/40 bg-danger/10 p-3.5 text-xs font-medium text-danger leading-relaxed"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {(!token || errorMsg) && (
          <Link
            href="/forgot-password"
            className="md-action inline-flex h-12 items-center rounded-pill bg-primary-container px-5 font-semibold text-on-primary-container"
          >
            Request a new reset link
          </Link>
        )}

        <p className="border-t border-auth-border pt-5 text-sm text-text-muted">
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

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-auth-canvas">
          <Loader2
            className="h-7 w-7 animate-spin text-primary motion-reduce:animate-none"
            aria-hidden="true"
          />
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
