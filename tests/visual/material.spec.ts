import { test, expect } from '../browser/fixtures';
import { code } from '../browser/fixtures';
import { id, status, event } from '../browser/data';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const guest = [
  '/',
  '/about',
  '/events',
  '/events/' + event.slug,
  '/team',
  '/privacy',
  '/terms',
  '/verify',
  '/verify/' + code,
  '/verify/passport/' + code,
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];
const signed = [
  '/dashboard',
  '/account',
  '/documents',
  '/health',
  '/id-card',
  '/passport',
  '/scanner',
  '/workspaces',
  '/workspaces/tech',
  ...[
    'attendance',
    'certificates',
    'drives',
    'event-planning',
    'finance',
    'handover',
    'members',
    'payments',
    'people',
    'settings',
    'terms',
    'venues',
  ].map((n) => '/admin/' + n),
];
for (const width of [390, 820, 1440])
  for (const theme of ['light', 'dark'] as const) {
    test(theme + ' ' + width, async ({ page, api }) => {
      test.setTimeout(240000);
      const dir = join('test-results', 'material', theme + '-' + width);
      mkdirSync(dir, { recursive: true });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
      const fixtures: Record<string, unknown> = {
        '/me/passport': {
          student: {
            id,
            name: 'Test Student',
            email: 'student@example.test',
            enrollmentNo: '123456',
            branch: 'CSE',
            year: 3,
            status: 'active',
          },
          activities: [],
          summary: {
            eventsAttended: 0,
            certificatesEarned: 0,
            committeeTenures: 0,
            totalActivities: 0,
          },
          latestPassport: null,
        },
        '/attendance/sessions': { data: [] },
        '/admin/drives': { data: [{ id, type: 'membership', ...status.membership_drive }] },
        '/users': { data: [], meta: { total: 0, total_pages: 1 } },
        '/admin/terms': { data: [] },
        '/admin/rollover/history': { data: [] },
        '/venues': { data: [] },
        '/membership/ledger': {
          drive: { plans: [], upi: null, finishPending: true },
          history: [],
          accepting: false,
          available: 0,
          reserved: 0,
          refunded: 0,
          items: [],
        },
        '/membership/health': { lastRun: null, lastBackup: null, failures: 0 },
        '/health': { status: 'ok' },
        '/health/ready': { status: 'ready', database: 'connected' },
      };
      await page.route('**/api/**', (route) => {
        const path = new URL(route.request().url()).pathname.slice(4);
        return fixtures[path] ? route.fulfill({ json: fixtures[path] }) : route.fallback();
      });
      const report = [];
      for (const route of [...guest, ...signed]) {
        api.role = guest.includes(route)
          ? 'guest'
          : route.startsWith('/workspaces')
            ? 'committee'
            : 'president';
        const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(360);
        const state = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - innerWidth,
          theme: getComputedStyle(document.documentElement).colorScheme,
          heading: document.querySelector('h1')?.textContent,
          unavailable:
            /unexpected request|unable to load|something went wrong|not available|could not load|try again later/i.test(
              document.body.innerText,
            ),
        }));
        report.push({ route, status: response?.status(), ...state });
        const capture = () =>
          page.screenshot({
            path: join(dir, (route.slice(1).replaceAll('/', '-') || 'home') + '.png'),
            animations: 'disabled',
            fullPage: true,
          });
        try {
          await capture();
        } catch (error) {
          // Chromium sometimes fails its first capture while the compositor settles.
          if (!(error instanceof Error && error.message.includes('Unable to capture screenshot')))
            throw error;
          await page.waitForTimeout(500);
          await capture();
        }
        expect.soft(state.theme, route).toBe(theme);
        expect.soft(state.unavailable, route).toBe(false);
        expect.soft(response?.status(), route).toBeLessThan(400);
        expect.soft(state.overflow, route).toBeLessThanOrEqual(0);
      }
      writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2));
    });
  }
