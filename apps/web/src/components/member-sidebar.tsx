'use client';

import '@/styles/dashboard-motion.css';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Brand, MobileNavigation, DestinationLink, ThemeSwitch } from './adaptive-nav';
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
  PanelsTopLeft,
  Receipt,
  ScanLine,
  Settings,
  UserRound,
  Users,
  Wallet,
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

// Animate the selected background only. Icons, labels and focus stay on the actual link.
function useDashboardIndicator(pathname: string) {
  const previous = useRef(pathname);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = pathname;
    if (from === pathname || (from !== '/dashboard' && pathname !== '/dashboard')) return;
    const shell = document.querySelector<HTMLElement>('[data-member-nav]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (
      !shell ||
      shell.dataset.input !== 'pointer' ||
      reduced.matches ||
      !Element.prototype.animate ||
      !('pseudoElement' in KeyframeEffect.prototype)
    )
      return;
    const animations: Animation[] = [];
    for (const nav of shell.querySelectorAll('.md-drawer nav, .md-compact')) {
      if (!nav.getClientRects().length) continue;
      const origin = Array.from(nav.querySelectorAll('a')).find((link) => link.pathname === from);
      const target = nav.querySelector('a[aria-current="page"]');
      if (!origin || !target) continue;
      const start = (origin.querySelector('.md-indicator') ?? origin).getBoundingClientRect();
      const pill = target.querySelector('.md-indicator') ?? target;
      const end = pill.getBoundingClientRect();
      const bounds = nav.getBoundingClientRect();
      if (
        Math.min(start.top, end.top) < bounds.top - 1 ||
        Math.max(start.bottom, end.bottom) > bounds.bottom + 1
      )
        continue;
      pill.setAttribute('data-moving', '');
      const animation = pill.animate(
        [
          {
            transform:
              'translate(' + (start.left - end.left) + 'px,' + (start.top - end.top) + 'px)',
          },
          { transform: 'translate(0,0)' },
        ],
        { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::before' },
      );
      const reset = () => pill.removeAttribute('data-moving');
      animation.onfinish = reset;
      animations.push(animation);
    }
    const stop = () => {
      animations.forEach((animation) => animation.cancel());
      shell.querySelectorAll('[data-moving]').forEach((el) => el.removeAttribute('data-moving'));
    };
    reduced.addEventListener('change', stop);
    shell.addEventListener('keydown', stop);
    shell.addEventListener('pointerdown', stop);
    return () => {
      stop();
      reduced.removeEventListener('change', stop);
      shell.removeEventListener('keydown', stop);
      shell.removeEventListener('pointerdown', stop);
    };
  }, [pathname]);
}

export function MemberSidebar({ user }: { user: CurrentUser }) {
  const { logout } = useAuth();
  const pathname = usePathname();
  useDashboardIndicator(pathname);
  useEffect(() => {
    document.querySelector('aside nav [aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
  }, [pathname]);

  const quick = sections(user)
    .flatMap(([, items]) => items)
    .filter((item) => item[3] !== false)
    .slice(0, 4);
  const panel = (
    <>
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
              {links.map((item) => (
                <DestinationLink key={item[0]} item={item} />
              ))}
            </div>
          );
        })}
      </nav>
      <div className="px-4 pb-3">
        <ThemeSwitch />
      </div>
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
            void logout();
          }}
        >
          <LogOut size={19} />
        </button>
      </div>
    </>
  );
  return (
    <>
      <aside className="md-drawer">
        <div className="flex h-full w-full flex-col bg-surface-low text-text">
          <div className="flex min-h-20 items-center justify-between px-4">
            <Brand />
          </div>
          {panel}
        </div>
      </aside>
      <MobileNavigation id="member-drawer" items={quick}>
        {panel}
      </MobileNavigation>
    </>
  );
}
