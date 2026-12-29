'use client';
import { MotionButton } from '@/components/ui/motion-controls';
import { MotionPanel } from './ui/motion-presence';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { House, Users, CalendarDays, Info, Menu } from 'lucide-react';
import { useAuth } from './auth-context';
import { useDriveOpen } from './landing/drive-status';
import { Brand, ThemeSwitch, CompactNav, DestinationLink, type Destination } from './adaptive-nav';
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
  const [menu, setMenu] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    const desktop = matchMedia('(min-width:1200px)');
    const close = () => setMenu(false);
    close();
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, [pathname]);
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
      <header className="md-top">
        <Brand />
        {!isLoading && (
          <ButtonLink size="sm" variant="tonal" href={user ? '/dashboard' : '/login'}>
            {user ? 'Dashboard' : 'Sign in'}
          </ButtonLink>
        )}
      </header>
      <div
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
        }}
        onKeyDown={(e) => {
          if (menu && e.key === 'Escape') {
            setMenu(false);
            toggle.current?.focus();
          }
        }}
      >
        <CompactNav items={links}>
          <MotionButton
            ref={toggle}
            className="md-compact-item"
            aria-label="Toggle navigation menu"
            aria-expanded={menu}
            aria-controls={menu ? 'compact-navigation' : undefined}
            onClick={() => setMenu(!menu)}
          >
            <span className="md-indicator md-destination">
              <Menu size={22} aria-hidden />
            </span>
            More
          </MotionButton>
        </CompactNav>
        {menu && (
          <MotionPanel
            id="compact-navigation"
            className="md-menu md-popover"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) setMenu(false);
            }}
          >
            {actions}
            <ThemeSwitch />
          </MotionPanel>
        )}
      </div>
    </>
  );
}
