'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { apiClient, ApiError } from '@/lib/api-client';
import { AuthLayout } from '@/components/auth/auth-layout';

function VerifyEmailContent() {
  const token = useSearchParams().get('token');
  return <VerifyToken key={token} token={token} />;
}

function VerifyToken({ token }: { token: string | null }) {
  const router = useRouter();

  const [loading, setLoading] = useState(Boolean(token));
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(5);

  const submittedToken = useRef<string | null>(null);
  const handleVerify = useCallback(async (tokenToVerify: string) => {
    setLoading(true);
    setErrorMsg(null);

    try {
      await apiClient.post('/auth/verify-email', { token: tokenToVerify });
      setSuccess(true);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Verification failed. Token may be invalid or expired.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token && submittedToken.current !== token) {
      submittedToken.current = token;
      void handleVerify(token);
    }
  }, [token, handleVerify]);

  useEffect(() => {
    if (!success) return;
    if (countdown === 0) {
      router.replace('/login');
      return;
    }
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [success, countdown, router]);

  const panelDetail = (
    <div className="inline-flex items-center gap-3 rounded-md border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/80">
      <Mail className="h-5 w-5 shrink-0 text-white/75" aria-hidden="true" />
      <span>
        {loading
          ? 'Checking your verification token...'
          : success
            ? 'Email confirmed — you are all set.'
            : 'Open the link sent to your GCET inbox.'}
      </span>
    </div>
  );

  return (
    <AuthLayout
      headline="Check your inbox."
      subheadline="Confirming your GCET email keeps branch memberships and event passes verified."
      terminalSnippet="> auth.verify(token)"
      panelDetail={panelDetail}
    >
      <div className="space-y-6 text-left">
        <div className="space-y-1.5">
          <h1 className="font-auth-display text-3xl sm:text-4xl font-bold tracking-tight text-text">
            Verify your email
          </h1>
        </div>

        {/* State (b): Verifying */}
        {loading ? (
          <div className="flex items-center gap-3 rounded-md border-[1.5px] border-auth-border bg-surface p-5 text-sm text-text-muted">
            <Loader2
              className="h-5 w-5 shrink-0 animate-spin text-primary motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span>Verifying your link with the CSI GCET server...</span>
          </div>
        ) : success ? (
          /* State (c): Success with redirect countdown */
          <div className="space-y-5">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-success/15 text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-semibold text-text">Email verified</p>
              <p className="text-sm leading-relaxed text-text-muted">
                Your CSI GCET account is now active. Redirecting to sign in in{' '}
                <strong className="font-semibold text-text">{countdown}s</strong>...
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex h-12 w-full items-center justify-center rounded-md bg-auth-accent px-5 text-sm font-semibold text-auth-on-accent transition-all hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-auth-navy focus-visible:ring-offset-2"
            >
              Back to sign in
            </Link>
          </div>
        ) : errorMsg ? (
          /* State (d): Expired / invalid token */
          <div className="space-y-5">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border-[1.5px] border-danger/40 bg-danger/10 p-4 text-xs font-medium text-danger leading-relaxed"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
            <p className="text-sm leading-relaxed text-text-muted">
              This verification link may have expired or already been used. Try signing in if you already verified your account. Otherwise, contact the branch for help.
            </p>
            {/* TODO: Wire POST /auth/resend-verification here once the backend endpoint is added. */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-12 flex-1 items-center justify-center rounded-md bg-auth-accent px-5 text-sm font-semibold text-auth-on-accent transition-all hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-auth-navy focus-visible:ring-offset-2"
              >
                Back to sign up
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 flex-1 items-center justify-center rounded-md border-[1.5px] border-auth-border bg-surface px-5 text-sm font-semibold text-text hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Back to sign in
              </Link>
            </div>
          </div>
        ) : (
          /* State (a): No token */
          <div className="space-y-5">
            <p className="text-sm leading-relaxed text-text-muted">
              Hmm, this link looks incomplete. Open the verification email we sent to your GCET
              inbox and click the link there.
            </p>
            <Link
              href="/login"
              className="inline-flex h-12 w-full items-center justify-center rounded-md border-[1.5px] border-auth-border bg-surface px-5 text-sm font-semibold text-text hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Back to sign in
            </Link>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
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
      <VerifyEmailContent />
    </Suspense>
  );
}
