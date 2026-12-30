'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useDrawerSwipe } from './use-drawer-swipe';
import { Menu, Moon, Sun, Monitor, type LucideIcon } from 'lucide-react';

export type Destination = [href: string, label: string, icon: LucideIcon, visible?: boolean];
const themes = ['system', 'light', 'dark'] as const;
type Mode = (typeof themes)[number];
export function ThemeSwitch() {
  const [mode, setMode] = useState<Mode>('system');
  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      let value;
      try {
        value = localStorage.getItem('csi:theme');
      } catch {
        value = 'system';
      }
      const selected = value === 'dark' || value === 'light' ? value : 'system';
      setMode(selected);
      document.documentElement.dataset.theme =
        selected === 'system' ? (system.matches ? 'dark' : 'light') : selected;
    };
    sync();
    const reflectChoice = (event: Event) => setMode((event as CustomEvent<Mode>).detail);
    window.addEventListener('csi:appearance', reflectChoice);
    system.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('csi:appearance', reflectChoice);
      system.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return (
    <div role="group" aria-label="Color theme" className="flex rounded-pill bg-surface-strong p-1">
      {themes.map((value) => {
        const Icon = value === 'light' ? Sun : value === 'dark' ? Moon : Monitor;
        return (
          <button
            key={value}
            aria-label={value + ' theme'}
            title={value + ' theme'}
            type="button"
            aria-pressed={mode === value}
            className={
              'md-action grid min-h-11 min-w-11 flex-1 place-items-center rounded-pill ' +
              (mode === value ? 'bg-surface text-primary' : 'text-text-muted')
            }
            onClick={() => {
              window.dispatchEvent(new CustomEvent('csi:appearance', { detail: value }));
              try {
                localStorage.setItem('csi:theme', value);
              } catch {
                // The selected appearance still works when storage is blocked.
              }
              document.documentElement.dataset.theme =
                value === 'system'
                  ? matchMedia('(prefers-color-scheme: dark)').matches
                    ? 'dark'
                    : 'light'
                  : value;
            }}
          >
            <Icon size={19} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
export function Brand({ close }: { close?: () => void }) {
  const path = usePathname();
  const Home = path === '/scanner' ? 'a' : Link;
  return (
    <Home
      href="/"
      onClick={close}
      className="inline-flex shrink-0 items-center gap-3 rounded-lg font-display text-lg font-bold tracking-tight text-text"
    >
      <Image
        src="/brand/csi-logo.png"
        className="rounded-full bg-paper p-0.5"
        width={40}
        height={40}
        alt=""
        priority
      />
      CSI GCET SB
    </Home>
  );
}

export function DestinationLink({
  item,
  compact = false,
  close,
}: {
  item: Destination;
  compact?: boolean;
  close?: () => void;
}) {
  const pathname = usePathname();
  const [href, label, Icon] = item;
  const active = pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
  const Anchor = pathname === '/scanner' || href === '/scanner' ? 'a' : Link;
  return (
    <Anchor
      href={href}
      onClick={close}
      aria-current={active ? 'page' : undefined}
      className={
        compact
          ? 'md-compact-item'
          : 'md-destination flex min-h-12 items-center gap-3 rounded-pill px-4 text-sm font-semibold ' +
            (active ? 'bg-primary-container text-on-primary-container' : 'text-text-muted')
      }
    >
      <span className={compact ? 'md-destination md-indicator' : ''}>
        <Icon size={compact ? 22 : 20} aria-hidden />
      </span>
      <span>{compact && label === 'Activity passport' ? 'Passport' : label}</span>
    </Anchor>
  );
}

export function CompactNav({ items, children }: { items: Destination[]; children?: ReactNode }) {
  return (
    <nav aria-label="Quick navigation" className="md-compact">
      {items.map((item) => (
        <DestinationLink key={item[0]} item={item} compact />
      ))}
      {children}
    </nav>
  );
}

export function MobileNavigation({
  id,
  items,
  action,
  children,
}: {
  id: string;
  items: Destination[];
  action?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const swipe = useDrawerSwipe();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const dialog = drawer.current;
    const desktop = matchMedia('(min-width:1200px)');
    const close = () => dialog?.close();
    close();
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, [pathname]);
  return (
    <>
      <header className="md-top">
        <Brand />
        {action}
      </header>
      <CompactNav items={items}>
        <button
          className="md-compact-item"
          ref={trigger}
          aria-label="Toggle navigation menu"
          aria-haspopup="dialog"
          aria-controls={id}
          aria-expanded={open}
          onClick={() => {
            const dialog = drawer.current;
            if (!dialog || dialog.open) return;
            dialog.showModal();
            setOpen(true);
            dialog.focus({ preventScroll: true });
            dialog.querySelector('nav [aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
          }}
        >
          <span className="md-indicator md-destination">
            <Menu size={22} aria-hidden />
          </span>
          More
        </button>
      </CompactNav>
      <dialog
        id={id}
        className="mobile-navigation"
        aria-label="Navigation"
        ref={drawer}
        aria-description="Swipe right, tap outside or press Escape to close."
        {...swipe.handlers}
        onClose={(e) => {
          if (e.currentTarget.open) return;
          swipe.reset(e.currentTarget);
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(e) => {
          if (
            e.target === e.currentTarget ||
            (e.target as Element).closest('a,button[aria-label="Sign Out"]')
          )
            e.currentTarget.close();
        }}
      >
        <div className="flex h-full flex-col">
          <div className="mobile-navigation-head">
            <Brand />
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
