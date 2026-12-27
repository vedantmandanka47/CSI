'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';

interface AuthLayoutProps {
  headline: string;
  subheadline?: string;
  terminalSnippet: string;
  panelDetail?: React.ReactNode;
  children: React.ReactNode;
}

export function AuthLayout({
  headline,
  subheadline,
  terminalSnippet,
  panelDetail,
  children,
}: AuthLayoutProps) {
  return (
    <div className="auth-stage min-h-screen bg-auth-canvas font-auth-sans text-text lg:grid lg:grid-cols-12">
      {/* Mobile Slim Branded Header */}
      <header className="flex items-center justify-between rounded-2xl bg-auth-navy px-5 py-4 text-white lg:hidden">
        <Link href="/" className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white p-0.5">
            <Image
              src="/brand/csi-logo.png"
              alt="CSI GCET Logo"
              width={28}
              height={28}
              className="h-full w-full object-contain"
              priority
            />
          </span>
          <span className="font-auth-display text-sm font-bold tracking-tight">CSI GCET SB</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm px-1.5 py-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
      </header>

      {/* Desktop Left Branded Navy Panel */}
      <aside
        className="relative hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between overflow-hidden rounded-3xl bg-auth-navy p-8 xl:p-12 text-white"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--color-auth-navy-subtle) 1px, transparent 1px), linear-gradient(to bottom, var(--color-auth-navy-subtle) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      >
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white p-1">
            <Image
              src="/brand/csi-logo.png"
              alt="CSI GCET Student Branch Logo"
              width={36}
              height={36}
              className="h-full w-full object-contain"
              priority
            />
          </div>
          <div>
            <span className="font-auth-display block text-base font-bold tracking-tight">
              CSI GCET SB
            </span>
            <span className="block text-xs text-white/70">
              Computer Society of India &bull; Region III
            </span>
          </div>
        </div>

        <div className="relative z-10 my-auto py-10 space-y-6">
          <div className="space-y-3">
            <p className="font-auth-display text-4xl xl:text-5xl font-bold tracking-tight leading-[1.08] text-white">
              {headline}
            </p>
            {subheadline && (
              <p className="max-w-md text-sm leading-relaxed text-white/75">{subheadline}</p>
            )}
          </div>
          {panelDetail}
        </div>

        <div className="relative z-10 border-t border-white/15 pt-5">
          <code className="font-mono text-xs text-white/70">{terminalSnippet}</code>
        </div>
      </aside>

      {/* Account form */}
      <div className="lg:col-span-7 flex min-w-0 flex-col justify-between gap-5 py-5 sm:px-6 lg:px-10">
        <nav aria-label="Account navigation" className="hidden lg:flex items-center justify-end">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-auth-accent rounded-sm px-2 py-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </nav>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-xl my-auto rounded-2xl bg-surface p-5 sm:p-9 motion-safe:animate-[auth-enter_200ms_ease-out]">
          {children}
        </main>

        <footer className="pt-6 text-xs text-text-muted">
          G H Patel College of Engineering &amp; Technology &bull; Vallabh Vidyanagar
        </footer>
      </div>
    </div>
  );
}
