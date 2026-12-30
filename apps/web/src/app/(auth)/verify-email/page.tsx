'use client';

import '@/styles/profile-motion.css';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useLinkToken } from '@/components/auth/use-link-token';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import { apiClient, ApiError } from '@/lib/api-client';
import { AuthButton } from '@/components/auth/auth-button';
import { AuthInput } from '@/components/auth/auth-input';
import { Notice } from '@/components/ui/feedback';
import { AuthLayout } from '@/components/auth/auth-layout';

function ResendVerification() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function resend(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError('');
    try {
      await apiClient.post('/auth/resend-verification', { email });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Please try again later.');
    } finally {
      setSending(false);
    }
  }

  if (sent)
    return <p role="status">If verification is pending, check your inbox for a new link.</p>;
  return (
    <form className="space-y-5" onSubmit={resend}>
      <AuthInput
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        label="Email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <AuthButton isLoading={sending} loadingText="Sending...">
        Resend verification link
      </AuthButton>
      {error && <Notice error>{error}</Notice>}
    </form>
  );
}

function VerifyEmailContent() {
  const token = useLinkToken();
  return <VerifyToken key={token} token={token} />;
}

function VerifyToken({ token }: { token: string | null }) {
  const router = useRouter();

  const [loading, setLoading] = useState(Boolean(token));
  const [notice,setNotice]=useState('');
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(5);

  const submittedToken = useRef<string | null>(null);
  const handleVerify = useCallback(async (tokenToVerify: string) => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const result=await apiClient.post<{message:string}>('/auth/verify-email', { token: tokenToVerify }); setNotice(result?.message??'');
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
            : 'Open the link sent to your inbox.'}
      </span>
    </div>
  );

  return (
    <AuthLayout
      headline="Check your inbox."
      subheadline="Verify your email to track your application. Membership approval is separate."
      scene="verify"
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
          <div
            role="status"
            className="flex items-center gap-3 rounded-md border-[1.5px] border-auth-border bg-surface p-5 text-sm text-text-muted"
          >
            <Loader2
              className="h-5 w-5 shrink-0 animate-spin text-primary motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span>Verifying your link with the CSI GCET server...</span>
          </div>
        ) : success ? (
          /* State (c): Success with redirect countdown */
          <div role="status" className="space-y-5">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-success/15 text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <p className="text-base font-semibold text-text">Email verified</p>
              <p className="text-sm leading-relaxed text-text-muted">
                {notice} Redirecting to sign in in{' '}
                <strong className="font-semibold text-text">{countdown}s</strong>...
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
          <div className="space-y-5">
            {errorMsg && <Notice error>{errorMsg}</Notice>}
            <p className="text-sm leading-relaxed text-text-muted">
              Open the verification link in your inbox or request a new one below.
            </p>
            <ResendVerification />
            <Link
              href="/login"
              className="md-action inline-flex h-12 items-center rounded-pill bg-primary-container px-5 font-semibold text-on-primary-container"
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
