import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { usePathname } from 'next/navigation';
import { SiteChrome } from '@/components/site-chrome';
import { AuthLayout } from '@/components/auth/auth-layout';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
vi.mock('@/components/auth-context', () => ({ useAuth: () => ({ isAuthenticated: false }) }));

describe('Keyboard navigation landmarks', () => {
  it.each([
    '/verify',
    '/login',
    '/register',
    '/verify-email',
    '/forgot-password',
    '/reset-password',
  ])('links to a single focusable main on %s', (path) => {
    vi.mocked(usePathname).mockReturnValue(path);
    const heading = createElement('h1', null, 'Page title');
    const children =
      path === '/verify'
        ? heading
        : createElement(AuthLayout, {
            headline: 'Account',
            terminalSnippet: 'CSI',
            children: heading,
          });
    const html = renderToStaticMarkup(createElement(SiteChrome, { children }));
    expect(html.match(/<main\b/g)).toHaveLength(1);
    expect(html).toMatch(/<main id="main-content" tabindex="-1"/i);
    expect(html).toMatch(/<a href="#main-content"[^>]*>Skip to main content<\/a>.*<main .*<h1>/s);
    expect(html.match(/<h[1-6]\b/g)?.[0]).toBe('<h1');
    if (path === '/verify') expect(html).toContain('<h2');
  });
});
