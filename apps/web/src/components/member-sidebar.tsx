'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarPlus,
  ClipboardCheck,
  Contact,
  FileText,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelsTopLeft,
  Receipt,
  ScanLine,
  Settings,
  UserRound,
  Users,
  Wallet,
  X,
  ArrowRightLeft,
  type LucideIcon,
} from 'lucide-react';
import { type CurrentUser, PermissionCode as P } from '@csi/shared';
import { useAuth } from './auth-context';

const roleNames: Record<string, string> = { core: 'Head', subcore: 'Executive', vp: 'VP' };
type Item = [href: string, label: string, icon: LucideIcon, visible?: boolean];

function sections(user: CurrentUser): [string, Item[]][] {
  const has = (permission: P) => user.permissions.includes(permission);
  const role = (...names: string[]) => user.roles.some((r) => names.includes(r));
  const president = role('president');
  const leadership = role('president', 'vp');
  const oversight = role('faculty', 'mentor');
  const team = leadership || role('core', 'subcore', 'committee');
  return [
    [
      'Personal',
      [
        ['/dashboard', 'Dashboard', LayoutDashboard],
        ['/id-card', 'Member ID', IdCard, !user.applicant && has(P.SELF_IDCARD)],
        ['/passport', 'Activity passport', BookOpen, !user.applicant && has(P.SELF_DASHBOARD)],
        ['/account', 'Account', UserRound],
      ],
    ],
    [
      'Branch',
      [
        ['/events', 'Events', CalendarDays],
        ['/workspaces', 'Workspaces', PanelsTopLeft, team],
        ['/documents', 'Event documents', FileText, team || oversight],
        ['/scanner', 'Scanner', ScanLine, has(P.ATTENDANCE_TAKE)],
        ['/admin/attendance', 'Attendance', ClipboardCheck, has(P.ATTENDANCE_TAKE) || oversight],
        [
          '/admin/event-planning',
          'Event planning',
          CalendarPlus,
          leadership || role('core', 'faculty'),
        ],
        ['/admin/venues', 'Venues', Building2, has(P.VENUE_BOOK)],
        ['/admin/certificates', 'Certificate tasks', Award, leadership],
      ],
    ],
    [
      'Administration',
      [
        ['/admin/members', 'Applications', Contact, leadership || has(P.ROSTER_MANAGE)],
        ['/admin/people', 'Manage accounts', Users, has(P.ROSTER_MANAGE)],
        ['/admin/drives', 'Recruitment', CalendarDays, has(P.DRIVE_TOGGLE)],
        ['/admin/payments', 'Payments', Receipt, leadership || role('treasurer')],
        ['/admin/finance', 'Branch finances', Wallet, leadership || oversight || role('treasurer')],
        ['/admin/terms', 'Academic terms', BookOpen, has(P.SETTINGS_EDIT)],
        ['/admin/handover', 'Annual handover', ArrowRightLeft, leadership],
        ['/admin/settings', 'President settings', Settings, president],
        ['/health', 'Service health', Activity, president],
      ],
    ],
  ];
}

export function MemberSidebar({ user }: { user: CurrentUser }) {
  const { logout } = useAuth();
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();
  useEffect(() => {
    close();
    document.querySelector('aside nav [aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
    const desktop = window.matchMedia('(min-width: 1024px)');
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, [pathname]);

  const BrandLink = pathname === '/scanner' ? 'a' : Link;
  const brand = (
    <BrandLink onClick={close} className="flex items-center gap-3 font-display font-bold" href="/">
      <Image src="/brand/csi-logo.png" width={36} height={36} alt="" />
      CSI GCET SB
    </BrandLink>
  );
  const panel = (
    <div className="flex h-full flex-col bg-surface text-text">
      <div className="flex min-h-16 items-center justify-between border-b border-border px-5">
        {brand}
        <button
          className="grid size-11 place-items-center lg:hidden"
          aria-label="Close navigation"
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>
      <nav
        aria-label="Member navigation"
        className="member-scroll min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-5"
      >
        {sections(user).map(([title, items]) => {
          const links = items.filter(([, , , visible]) => visible !== false);
          if (!links.length) return null;
          return (
            <div key={title}>
              <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
                {title}
              </p>
              {links.map(([href, label, Icon]) => {
                const active =
                  pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
                // The scanner needs a fresh document for the camera permissions policy.
                const Destination = pathname === '/scanner' || href === '/scanner' ? 'a' : Link;
                return (
                  <Destination
                    key={href}
                    href={href}
                    onClick={close}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${active ? 'bg-primary text-primary-foreground' : 'text-text-muted hover:bg-surface-raised hover:text-text'}`}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </Destination>
                );
              })}
            </div>
          );
        })}
      </nav>
      <div className="flex items-center gap-3 border-t border-border px-4 py-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary"
        >
          {user.full_name.slice(0, 1)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user.full_name}</p>
          <p className="truncate text-xs capitalize text-text-muted">
            {user.applicant
              ? 'Membership applicant'
              : user.roles.map((r) => roleNames[r] ?? r).join(', ') || 'Member'}
          </p>
        </div>
        <button
          aria-label="Sign Out"
          title="Sign Out"
          className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-surface-raised"
          onClick={() => {
            close();
            void logout();
          }}
        >
          <LogOut size={19} />
        </button>
      </div>
    </div>
  );
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border lg:block">
        {panel}
      </aside>
      <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-surface px-3 lg:hidden">
        <button
          aria-label="Toggle navigation menu"
          aria-haspopup="dialog"
          aria-controls="member-drawer"
          onClick={() => {
            drawer.current?.showModal();
            drawer.current
              ?.querySelector('[aria-current="page"]')
              ?.scrollIntoView({ block: 'nearest' });
          }}
          className="grid size-11 place-items-center rounded-md hover:bg-surface-raised"
        >
          <Menu size={22} />
        </button>
        {brand}
      </header>
      <dialog
        ref={drawer}
        id="member-drawer"
        aria-label="Navigation"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[90vw] bg-surface p-0 backdrop:bg-text/50 lg:hidden"
      >
        {panel}
      </dialog>
    </>
  );
}
