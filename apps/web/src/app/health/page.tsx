'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth-context';
import { apiClient } from '@/lib/api-client';
import { RoleCode } from '@csi/shared';
import { ShieldAlert } from 'lucide-react';

interface HealthResponse {
  status: string;
  timestamp: string;
}

interface ReadyResponse {
  status: string;
  database: string;
  timestamp: string;
}

export default function HealthPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const isAdmin = Boolean(user && user.roles.includes(RoleCode.ADMIN));

  const [liveness, setLiveness] = useState<HealthResponse | null>(null);
  const [readiness, setReadiness] = useState<ReadyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [probing, setProbing] = useState<boolean>(false);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !isAdmin) return;

    let cancelled = false;
    setProbing(true);
    setError(null);

    Promise.allSettled([
      apiClient.get<HealthResponse>('/health'),
      apiClient.get<ReadyResponse>('/health/ready'),
    ])
      .then(([liveResult, readyResult]) => {
        if (cancelled) return;

        if (liveResult.status === 'fulfilled') {
          setLiveness(liveResult.value);
        } else {
          setLiveness(null);
          setError('API Liveness probe failed');
        }

        if (readyResult.status === 'fulfilled') {
          setReadiness(readyResult.value);
        } else {
          setReadiness(null);
          setError((prev) => prev ?? 'API Readiness probe failed');
        }
      })
      .finally(() => {
        if (!cancelled) setProbing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, isAdmin]);

  if (authLoading) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl items-center justify-center px-4 py-12">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </main>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col items-center justify-center px-4 py-12 text-center">
        <div className="rounded-full bg-danger/10 p-4 ring-8 ring-danger/5">
          <ShieldAlert className="h-10 w-10 text-danger" aria-hidden="true" />
        </div>
        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-text">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-text-muted">
          System diagnostics and service health probes are restricted to platform administrators.
        </p>
        <div className="mt-6 flex items-center gap-3">
          {!isAuthenticated ? (
            <Link
              href="/login"
              className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90"
            >
              Sign In
            </Link>
          ) : null}
          <Link
            href="/"
            className="rounded-md border border-border bg-surface px-4 py-2 text-xs font-semibold text-text hover:bg-surface-raised"
          >
            Return Home
          </Link>
        </div>
      </main>
    );
  }

  const isHealthy = liveness?.status === 'ok' && readiness?.status === 'ready';

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h1 className="font-display text-3xl font-bold tracking-tight text-text">
            System Diagnostics &amp; Status
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
              probing
                ? 'bg-surface-raised text-text-muted border-border'
                : isHealthy
                  ? 'bg-success/15 text-success border-success/30'
                  : 'bg-danger/15 text-danger border-danger/30'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                probing ? 'bg-text-muted animate-pulse' : isHealthy ? 'bg-success animate-pulse' : 'bg-danger'
              }`}
            />
            {probing ? 'Checking Services...' : isHealthy ? 'All Systems Operational' : 'Degraded Connectivity'}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
          Real-time service discovery and reverse proxy connectivity status for CSI GCET platform services.
        </p>
      </div>

      {/* Service Status Cards */}
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-sm space-y-5">
        <h2 className="font-display font-semibold text-text text-base border-b border-border pb-3">
          Component Health Probes
        </h2>

        <div className="space-y-3 text-xs sm:text-sm">
          <div className="flex items-center justify-between py-2 border-b border-border/50">
            <div>
              <span className="font-medium text-text block">Next.js Edge Web Service</span>
              <span className="text-xs text-text-muted">Port 3000 &bull; Same-origin proxy host</span>
            </div>
            <span className="rounded bg-success/10 px-2 py-0.5 text-xs font-semibold text-success border border-success/20">
              Active &bull; Operational
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-border/50">
            <div>
              <span className="font-medium text-text block">NestJS Core API Service</span>
              <span className="text-xs text-text-muted">Port 4000 &bull; Express HTTP Engine</span>
            </div>
            <span
              className={`rounded px-2 py-0.5 text-xs font-semibold border ${
                liveness?.status === 'ok'
                  ? 'bg-success/10 text-success border-success/20'
                  : 'bg-danger/10 text-danger border-danger/20'
              }`}
            >
              {liveness?.status === 'ok' ? 'Connected (via proxy)' : 'Unreachable'}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-border/50">
            <div>
              <span className="font-medium text-text block">PostgreSQL Primary Database</span>
              <span className="text-xs text-text-muted">Relational store with exclusion constraints</span>
            </div>
            <span
              className={`rounded px-2 py-0.5 text-xs font-semibold border ${
                readiness?.database === 'connected'
                  ? 'bg-success/10 text-success border-success/20'
                  : 'bg-danger/10 text-danger border-danger/20'
              }`}
            >
              {readiness?.database === 'connected' ? 'Connected (Ready)' : 'Disconnected'}
            </span>
          </div>

          {error && (
            <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
              {error}
            </div>
          )}

          {readiness?.timestamp && (
            <div className="flex items-center justify-between pt-2 text-xs text-text-muted">
              <span>Probe Timestamp:</span>
              <span className="font-mono text-text">{readiness.timestamp}</span>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <Link href="/" className="text-xs font-semibold text-primary hover:underline">
          Return to Branch Homepage
        </Link>
      </div>
    </div>
  );
}
