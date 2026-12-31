'use client';
import { House, Users, CalendarDays, Info } from 'lucide-react';
import { useAuth } from './auth-context';
import { useDriveOpen } from './landing/drive-status';
import {
  Brand,
  ThemeSwitch,
  MobileNavigation,
  DestinationLink,
  type Destination,
} from './adaptive-nav';
import { ButtonLink } from './ui/button';

const links: Destination[] = [
  ['/', 'Home', House],
  ['/events', 'Events', CalendarDays],
  ['/team', 'Team', Users],
  ['/about', 'About', Info],
];
export function Navbar() {
  const { user, isLoading } = useAuth();
  const open = useDriveOpen();
  const actions = isLoading ? (
    <span className="h-10 rounded-pill bg-surface-raised" />
  ) : user ? (
    <ButtonLink size="sm" href="/dashboard">
      Dashboard
    </ButtonLink>
  ) : (
    <>
      <ButtonLink size="sm" variant={open ? 'tonal' : 'primary'} href="/login">
        Sign in
      </ButtonLink>
      {open && <ButtonLink href="/register">Join</ButtonLink>}
    </>
  );
  return (
    <>
      <aside className="md-drawer member-scroll flex-col gap-6 overflow-y-auto px-4 py-5">
        <Brand />
        <p className="px-3 text-md-label-lg text-text-muted">Computer Society of India</p>
        <nav aria-label="Primary navigation" className="space-y-1">
          {links.map((item) => (
            <DestinationLink item={item} key={item[0]} />
          ))}
        </nav>
        <div className="grid gap-3 border-t border-border pt-5">{actions}</div>
        <div className="mt-auto">
          <ThemeSwitch />
        </div>
      </aside>
      <MobileNavigation
        id="compact-navigation"
        items={links}
        action={
          !isLoading && (
            <ButtonLink size="sm" variant="tonal" href={user ? '/dashboard' : '/login'}>
              {user ? 'Dashboard' : 'Sign in'}
            </ButtonLink>
          )
        }
      >
        <div className="member-scroll flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 py-4">
          <nav aria-label="Primary navigation" className="space-y-1">
            {links.map((item) => (
              <DestinationLink key={item[0]} item={item} />
            ))}
          </nav>
          <div className="grid gap-3 border-t border-border pt-5">{actions}</div>
        </div>
        <div className="shrink-0 px-4 py-3">
          <ThemeSwitch />
        </div>
      </MobileNavigation>
    </>
  );
}
