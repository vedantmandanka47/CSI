'use client';

import { DriveProvider, useDriveOpen } from '@/components/landing/drive-status';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Notice } from '@/components/ui/feedback';
import '@/styles/login-prototype.css';
import { Calendar, Check } from 'lucide-react';
import { useAuth } from '@/components/auth-context';
import { apiClient, ApiError } from '@/lib/api-client';
import { AuthLayout } from '@/components/auth/auth-layout';
import { AuthInput } from '@/components/auth/auth-input';
import { PasswordInput } from '@/components/auth/password-input';
import { AuthButton } from '@/components/auth/auth-button';
import type { PublicEventSummary } from '@csi/shared';
import { loginDestination, upcomingTitle, upcomingEventPath } from '@/lib/event-navigation';

export default function LoginPage() {
  // Fetch drive status only once this route has hydrated its server markup.
  return (
    <DriveProvider>
      <LoginForm />
    </DriveProvider>
  );
}

function LoginForm() {
  const driveOpen = useDriveOpen();
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'password' | 'setup' | 'otp'>('password');
  const [token, setToken] = useState('');
  const [secret, setSecret] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingVerification, setPendingVerification] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [nextEvent, setNextEvent] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get<{ data: PublicEventSummary[] }>(upcomingEventPath)
      .then((res) => {
        if (!cancelled) setNextEvent(upcomingTitle(res));
      })
      .catch(() => {
        // Non-blocking fallback to static tagline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setPendingVerification(false);
    setSubmitting(true);

    try {
      if (step === 'setup') {
        const result = await apiClient.post<{ secret: string }>('/auth/mfa/setup', {
          token: token.trim(),
        });
        setSecret(result.secret);
        setToken('');
        setStep('otp');
        setSubmitting(false);
        return;
      }
      const signedIn = await login({ email, password, ...(step === 'otp' ? { otp } : {}) });
      setAuthenticated(true);
      router.push(signedIn.applicant ? '/dashboard' : loginDestination(window.location.search));
    } catch (err: unknown) {
      setAuthenticated(false);
      if (err instanceof ApiError) {
        if (err.code === 'MFA_SETUP') {
          setStep('setup');
          setSecret('');
        }
        if (err.code === 'MFA_REQUIRED') setStep('otp');
        setErrorMsg(
          err.code === 'MFA_SETUP' || (err.code === 'MFA_REQUIRED' && !otp) ? null : err.message,
        );
        setPendingVerification(err.code === 'ACCOUNT_PENDING');
      } else {
        setErrorMsg('Failed to sign in. Please verify your credentials and network connection.');
      }
      setSubmitting(false);
    }
  };

  const panelDetail = nextEvent ? (
    <div className="rounded-md border border-white/15 bg-white/5 p-4 space-y-1.5">
      <div className="flex items-center gap-2 text-xs font-medium text-white/70">
        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Next up on campus</span>
      </div>
      <p className="text-sm font-semibold text-white">{nextEvent}</p>
    </div>
  ) : (
    <p className="text-sm text-white/75">
      Workshops, hackathons, and verified event passes for GCET students.
    </p>
  );

  return (
    <AuthLayout
      headline="Welcome back."
      scene="login"
      panelDetail={panelDetail}
    >
      <div className="space-y-6 text-left">
        <div className="space-y-1.5">
          <h1 className="font-auth-display text-3xl sm:text-4xl font-bold tracking-tight text-text">
            Sign in
          </h1>
          <p className="text-sm text-text-muted">
            {step === 'password'
              ? 'Enter your email and password to continue.'
              : 'Complete two-step verification.'}
          </p>
        </div>

        {errorMsg && (
          <Notice error>
            {errorMsg}
            {pendingVerification && (
              <Link href="/verify-email" className="block font-semibold underline">
                Request another verification link
              </Link>
            )}
          </Notice>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {step === 'password' ? (
            <>
              <AuthInput
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                label="Email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />

              <PasswordInput
                id="password"
                name="password"
                autoComplete="current-password"
                label="Password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                labelRight={
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                  >
                    Forgot password?
                  </Link>
                }
              />
            </>
          ) : (
            <>
              <p className="break-all text-sm">Signing in as {email}</p>
              {step === 'setup' ? (
                <>
                  <p>Paste the setup code sent to your email. It expires in 10 minutes.</p>
                  <AuthInput
                    id="setup"
                    label="Email setup code"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    autoComplete="one-time-code"
                  />
                </>
              ) : (
                <>
                  {secret && (
                    <div className="space-y-2 text-sm">
                      <p>
                        Add a time-based account in your authenticator app using this private key.
                        Keep it safe and finish setup within 10 minutes.
                      </p>
                      <code className="block break-all rounded-md bg-surface-raised p-3 select-all">
                        {secret}
                      </code>
                    </div>
                  )}
                  <AuthInput
                    id="otp"
                    label="Authenticator code"
                    required
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                  />
                </>
              )}
              <button
                type="button"
                className="rounded-md text-sm font-semibold text-primary"
                onClick={() => {
                  setStep('password');
                  setPassword('');
                  setToken('');
                  setOtp('');
                  setSecret('');
                  setErrorMsg(null);
                }}
              >
                Start over
              </button>
            </>
          )}
          <div className="pt-1">
            <AuthButton
              type="submit"
              aria-live="polite"
              disabled={authenticated}
              isLoading={submitting && !authenticated}
              loadingText="Signing in..."
            >
              {authenticated ? (
                <span className="inline-flex items-center gap-2">
                  <Check aria-hidden="true" size={18} /> Signed in
                </span>
              ) : step === 'setup' ? 'Continue' : 'Sign in'}
            </AuthButton>
          </div>
        </form>

        {driveOpen&&(<p className="border-t border-auth-border pt-5 text-sm text-text-muted">
          New to the branch?{' '}
          <Link
            href="/register"
            className="font-semibold text-primary underline underline-offset-4 hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            Create an account
          </Link>
        </p>)}
      </div>
    </AuthLayout>
  );
}
