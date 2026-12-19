'use client';

import {useDriveOpen} from '@/components/landing/drive-status';
import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth-context';
import { PermissionCode, RoleCode } from '@csi/shared';

export function Navbar() {
  const driveOpen=useDriveOpen();
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const menuButton = useRef<HTMLButtonElement>(null);
  const desktop = isAuthenticated ? 'xl:flex' : 'md:flex';
  const compact = isAuthenticated ? 'xl:hidden' : 'md:hidden';

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const layout = window.matchMedia(isAuthenticated ? '(min-width: 1280px)' : '(min-width: 768px)');
    const close = () => setMobileMenuOpen(false);
    if (layout.matches) close();
    layout.addEventListener('change', close);
    return () => layout.removeEventListener('change', close);
  }, [isAuthenticated, mobileMenuOpen]);

  const isAdmin = Boolean(user && user.roles.includes(RoleCode.PRESIDENT));

  const isExecutive =
    user &&
    (user.roles.includes(RoleCode.PRESIDENT) ||
      user.roles.includes(RoleCode.VP));

  const isVolunteerOrExecutive =
    user &&
    (user.roles.includes(RoleCode.PRESIDENT) ||
      user.roles.includes(RoleCode.VP) ||
      user.roles.includes(RoleCode.CORE) ||
      user.roles.includes(RoleCode.SUBCORE) ||
      user.roles.includes(RoleCode.COMMITTEE));

  // A new document is needed when crossing the scanner's camera policy boundary.
  const linkComponent = (href: string) =>
    href === '/scanner' || pathname === '/scanner' ? 'a' : Link;

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/events', label: 'Events' },
    ...(isAuthenticated ? [{ href: '/dashboard', label: 'Dashboard' }] : []),
    ...(isAuthenticated && !user?.applicant && user?.permissions.includes(PermissionCode.SELF_DASHBOARD) ? [{ href: '/passport', label: 'Passport' }] : []),
    ...(isVolunteerOrExecutive ? [{ href: '/workspaces', label: 'Workspaces' }] : []),
    ...(user?.permissions.includes(PermissionCode.ATTENDANCE_TAKE) ? [{ href: '/scanner', label: 'Scanner' }] : []),
    ...(user?.permissions.includes(PermissionCode.VENUE_BOOK) ? [{ href: '/admin/venues', label: 'Venues' }] : []),
    ...(isExecutive||user?.roles.includes(RoleCode.TREASURER)?[{href:'/admin/payments',label:'Payments'}]:[]),
    { href: '/team', label: 'Team' },
    { href: '/about', label: 'About' },
    ...(isAdmin ? [{ href: '/admin/settings', label: 'Settings' }, { href: '/health', label: 'Status' }] : []),
  ];

  return (
    <header
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setMobileMenuOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && mobileMenuOpen) {
          setMobileMenuOpen(false);
          menuButton.current?.focus();
        }
      }}
      className="sticky top-0 z-40 w-full border-b-[1.5px] border-border bg-surface transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-7xl 2xl:max-w-screen-2xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand & Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-3 transition-opacity hover:opacity-90">
          <div className="relative h-10 w-10 overflow-hidden rounded-md border-[1.5px] border-border bg-surface p-1">
            <Image
              src="/brand/csi-logo.png"
              alt="CSI GCET Student Branch Logo"
              width={40}
              height={40}
              className="h-full w-full object-contain"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight text-text">
              CSI GCET SB
            </span>
            <span className="text-xs uppercase tracking-wider text-text-muted">
              Computer Society of India
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links with Active State */}
        <nav aria-label="Primary navigation" className={`hidden items-center gap-0.5 ${desktop}`}>
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const NavLink = linkComponent(link.href);
            return (
              <NavLink
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={`whitespace-nowrap rounded-md px-2 2xl:px-2.5 py-1.5 text-xs lg:text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-surface-raised font-semibold text-primary'
                    : 'text-text-muted hover:bg-surface-raised hover:text-text'
                }`}
              >
                {link.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Desktop Actions: Auth */}
        <div className={`hidden shrink-0 items-center gap-3 ${desktop}`}>
          {/* User Status / Login Buttons */}
          {isLoading ? (
            <div className="h-8 w-20 animate-pulse rounded-md bg-surface-raised" />
          ) : isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              {isExecutive && (
                <Link
                  href="/admin/members"
                  className="rounded-md border-[1.5px] border-border bg-surface px-3 py-1.5 text-xs font-medium text-text transition-colors hover:bg-surface-raised"
                >
                  Admin
                </Link>
              )}
              <Link
                href={user.permissions.includes(PermissionCode.SELF_IDCARD) ? '/id-card' : '/account'}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary-hover transition-colors hover:bg-primary/20"
              >
                <span>{user.permissions.includes(PermissionCode.SELF_IDCARD) ? 'ID Card' : 'Account'}</span>
              </Link>
              <div className="hidden max-w-24 flex-col text-right 2xl:flex">
                <span className="truncate text-xs font-semibold text-text" title={user.full_name}>{user.full_name}</span>
                <span className="text-xs uppercase tracking-wider text-text-muted">
                  {user.applicant ? 'applicant' : (user.roles[0] ?? 'member')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="rounded-md border-[1.5px] border-border bg-surface px-3 py-1.5 text-xs font-medium text-text transition-colors hover:bg-surface-raised"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4 whitespace-nowrap">
              <Link
                href="/login"
                className="whitespace-nowrap text-xs font-semibold text-text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-1.5 py-1"
              >
                Sign in
              </Link>
              {driveOpen&&(<Link
                href="/register"
                className="whitespace-nowrap rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-95 active:scale-[0.99] motion-reduce:transition-none"
              >
                Join
              </Link>)}
            </div>
          )}
        </div>

        {/* Mobile Actions: Menu Button */}
        <div className={`flex items-center gap-2 ${compact}`}>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="inline-flex items-center justify-center rounded-md p-2 text-text-muted hover:bg-surface-raised hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            ref={menuButton}
            aria-controls={mobileMenuOpen ? 'compact-navigation' : undefined}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
            >
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div id="compact-navigation" className={`max-h-[calc(100dvh-4rem)] overflow-auto border-b border-border bg-surface px-4 pb-4 pt-2 ${compact}`}>
          <nav aria-label="Main menu" className="flex flex-col gap-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              const NavLink = linkComponent(link.href);
              return (
                <NavLink
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-surface-raised font-semibold text-primary'
                      : 'text-text-muted hover:bg-surface-raised hover:text-text'
                  }`}
                >
                  {link.label}
                </NavLink>
              );
            })}

            <div className="mt-3 border-t border-border pt-3">
              {isAuthenticated && user ? (
                <div className="flex flex-col gap-2">
                  <div className="break-words px-3 text-xs text-text-muted">
                    Signed in as <span className="font-medium text-text">{user.full_name}</span>
                  </div>
                  <Link
                    href={user.permissions.includes(PermissionCode.SELF_IDCARD) ? '/id-card' : '/account'}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full rounded-md bg-primary/10 px-3 py-2 text-center text-sm font-semibold text-primary-hover hover:bg-primary/20"
                  >
                    {user.permissions.includes(PermissionCode.SELF_IDCARD) ? 'Digital ID Pass' : 'Account'}
                  </Link>
                  {isExecutive && (
                    <Link
                      href="/admin/members"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full rounded-md border-[1.5px] border-border px-3 py-2 text-center text-sm font-medium text-text hover:bg-surface-raised"
                    >
                      Executive Admin
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      void logout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full rounded-md border-[1.5px] border-border px-3 py-2 text-left text-sm font-medium text-text hover:bg-surface-raised"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full rounded-md border-[1.5px] border-border px-3 py-2 text-center text-sm font-medium text-text hover:bg-surface-raised"
                  >
                    Sign In
                  </Link>
                  {driveOpen&&(<Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full rounded-md bg-primary px-3 py-2 text-center text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    Register
                  </Link>)}
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
