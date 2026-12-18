'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Notice } from '@/components/ui/feedback';
import { Calendar } from 'lucide-react';
import { useAuth } from '@/components/auth-context';
import { apiClient, ApiError } from '@/lib/api-client';
import { AuthLayout } from '@/components/auth/auth-layout';
import { AuthInput } from '@/components/auth/auth-input';
import { PasswordInput } from '@/components/auth/password-input';
import { AuthButton } from '@/components/auth/auth-button';
import type { PublicEventSummary } from '@csi/shared';
import { loginDestination, upcomingTitle, upcomingEventPath } from '@/lib/event-navigation';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingVerification, setPendingVerification] = useState(false);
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
      await login({ email, password });
      router.push(loginDestination(window.location.search));
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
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
      terminalSnippet="> auth.session('csi-gcet')"
      panelDetail={panelDetail}
    >
      <div className="space-y-6 text-left">
        <div className="space-y-1.5">
          <h1 className="font-auth-display text-3xl sm:text-4xl font-bold tracking-tight text-text">
            Sign in
          </h1>
          <p className="text-sm text-text-muted">Enter your GCET credentials to continue.</p>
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

          <div className="pt-1">
            <AuthButton type="submit" isLoading={submitting} loadingText="Signing in...">
              Sign in
            </AuthButton>
          </div>
        </form>

        <p className="border-t border-auth-border pt-5 text-sm text-text-muted">
          New to the branch?{' '}
          <Link
            href="/register"
            className="font-semibold text-auth-navy underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
