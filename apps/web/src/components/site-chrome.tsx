'use client';

import { DriveProvider } from './landing/drive-status';
import React from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from './auth-context';
import { MemberSidebar } from './member-sidebar';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';

const AUTH_ROUTES = ['/login', '/register', '/forgot-password', '/verify-email', '/reset-password'];

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const publicPage = ['/', '/team', '/about', '/events', '/verify', '/terms', '/privacy'].some(
    (base) => pathname === base || pathname.startsWith(base + '/'),
  );
  const sidebarUser = publicPage ? null : user;
  const isAuthRoute = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  // Keep streamed route content isolated from hydration of the shared chrome.
  // Resolve event visibility before flushing the shell so notFound() can set HTTP 404.
  // Team cards must be readable without the script that reveals streamed Suspense content.
  // Give Home its own pending boundary so a streamed response can replace member content.
  const content =
    pathname === '/team' || pathname.startsWith('/events/') ? (
      children
    ) : (
      <React.Suspense key={pathname === '/' ? 'home' : 'content'} fallback={null}>
        {children}
      </React.Suspense>
    );

  const skipLink = (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:p-3"
    >
      Skip to main content
    </a>
  );

  if (isAuthRoute) {
    return (
      <>
        {skipLink}
        {content}
      </>
    );
  }

  return (
    <DriveProvider>
      <div
        className="md-shell flex min-h-screen flex-col"
        data-dashboard={pathname === '/dashboard' ? '' : undefined}
        data-member-nav={sidebarUser ? '' : undefined}
        data-home={pathname === '/' ? '' : undefined}
        onKeyDownCapture={(event) => {
          event.currentTarget.dataset.input = 'keyboard';
        }}
        onPointerDownCapture={(event) => {
          event.currentTarget.dataset.input = 'pointer';
        }}
        onPointerMoveCapture={(event) => {
          if (event.currentTarget.dataset.input === 'keyboard')
            event.currentTarget.dataset.input = 'pointer';
        }}
      >
        {skipLink}
        {sidebarUser ? <MemberSidebar user={sidebarUser} /> : <Navbar />}
        <main
          id="main-content"
          tabIndex={-1}
          className="min-h-[calc(100svh-4rem)] min-w-0 flex-1 scroll-mt-20"
        >
          {content}
        </main>
        <Footer />
      </div>
    </DriveProvider>
  );
}
