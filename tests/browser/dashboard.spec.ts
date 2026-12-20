import { test, expect } from './fixtures';
test('members request renewal without an open drive and view officer decisions', async ({
  page,
  api,
}) => {
  api.role = 'member';
  let renewal = false;
  await page.route('**/api/membership/mine', (route) =>
    route.fulfill({
      json: {
        renewal: true,
        plans: [{ years: 1, paise: 10000 }],
        accepting: true,
        enrollmentNo: '123456',
        items: renewal
          ? [
              {
                id: 'new',
                renewal: true,
                method: 'cash',
                years: 1,
                paise: 10000,
                status: 'paid',
                createdAt: '2026-01-01',
              },
            ]
          : [],
      },
    }),
  );
  await page.route('**/api/membership/renew', (route) => {
    renewal = route.request().postDataJSON().method === 'cash';
    return route.fulfill({ json: {} });
  });
  await page.goto('/dashboard');
  await expect(page.getByText(/days left/)).toBeVisible();
  await expect(page.getByText('Manage announcements')).toHaveCount(0);
  await page.getByText('Renew membership', { exact: true }).click();
  await page.getByLabel('Payment method').selectOption('cash');
  await page.getByRole('button', { name: 'Request renewal' }).click();
  await expect(page.getByText(/Payment confirmed/)).toBeVisible();
});
test('president targets an interview and sees the officer queue', async ({ page, api }) => {
  api.role = 'president';
  let audience = '';
  await page.route('**/api/me/home', (route) =>
    route.fulfill({
      json: {
        managed: [],
        notices: [],
        tasks: [],
        email: true,
        feed: true,
        canPublish: true,
        available: 12345,
        reserved: 0,
        payments: 3,
        decisions: 2,
        refunds: 1,
        driveOpen: true,
      },
    }),
  );
  await page.route('**/api/me/home/announcements', (route) => {
    audience = route.request().postDataJSON().audience;
    return route.fulfill({ json: { failed: 0 } });
  });
  await page.goto('/dashboard');
  await expect(page.getByText('Ready for approval')).toBeVisible();
  await page.getByText('Manage announcements').click();
  await page.getByLabel('Audience').selectOption({ label: 'Heads' });
  await page.locator('#subject').fill('Head interviews');
  await page.locator('#message').fill('Private schedule');
  await page.locator('#expires').fill('2035-12-31T12:00');
  await page.getByRole('button', { name: 'Publish announcement' }).click();
  await expect(page.getByText('Announcement published.')).toBeVisible();
  expect(audience).toBe('core');
});
test.describe('installed dashboard', () => {
  test.use({ serviceWorkers: 'allow', viewport: { width: 390, height: 844 }, isMobile: true });
  test('manifest icons load and signed-out records cannot reopen offline', async ({
    page,
    api,
    context,
  }) => {
    api.role = 'member';
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Test Student' })).toBeVisible();
    const manifest = await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      const url = document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href;
      const m = await (await fetch(url)).json();
      const icons = await Promise.all(
        m.icons.map(async (i: { src: string }) => {
          const blob = await (await fetch(i.src)).blob();
          return (await createImageBitmap(blob)).width;
        }),
      );
      return { icons, start: m.start_url, display: m.display };
    });
    expect(manifest).toEqual({ icons: [192, 512], start: '/dashboard', display: 'standalone' });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page.getByText('Sign in to see your records')).toBeVisible();
    expect(await page.evaluate(() => caches.keys())).toEqual([]);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText('CSI GCET is offline')).toBeVisible();
    await expect(page.getByText('Test Student')).toHaveCount(0);
  });
});

test('notification controls mute optional notices and restore defaults', async ({ page, api }) => {
  api.role = 'member';
  let email: boolean | null = true;
  await page.route('**/api/me/home', (route) =>
    route.fulfill({ json: { feed: true, email: email ?? true } }),
  );
  await page.route('**/api/me/home/preferences', (route) => {
    email = route.request().postDataJSON().email;
    return route.fulfill({ json: { saved: true } });
  });
  await page.goto('/account');
  const control = page.getByLabel('Email me about announcements');
  await control.uncheck();
  await page.getByRole('button', { name: 'Save notifications' }).click();
  await expect(page.getByText('Preferences saved.')).toBeVisible();
  await expect(control).not.toBeChecked();
  await page.getByRole('button', { name: 'Use branch defaults' }).click();
  await expect(page.getByText('Branch defaults restored.')).toBeVisible();
  await expect(control).toBeChecked();
});
for (const role of ['vp', 'treasurer', 'mentor', 'faculty', 'core', 'subcore'] as const) {
  test(role + ' sees the relevant dashboard actions', async ({ page, api }) => {
    api.role = role;
    const officer = role === 'treasurer' || role === 'vp';
    await page.route('**/api/me/home', (route) =>
      route.fulfill({
        json: {
          managed: [],
          notices: [],
          tasks: [],
          reviews:
            role === 'core'
              ? [{ id: '1', title: 'Poster', committee: { name: 'Design', code: 'design' } }]
              : [],
          feed: true,
          email: true,
          canPublish: role === 'vp',
          available: officer || role === 'mentor' ? 20000 : undefined,
          reserved: officer ? 500 : undefined,
          decisions: role === 'vp' ? 1 : undefined,
          payments: role === 'treasurer' ? 1 : undefined,
        },
      }),
    );
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Announcements' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Review payments' })).toHaveCount(officer ? 1 : 0);
    await expect(page.getByText('Manage announcements')).toHaveCount(role === 'vp' ? 1 : 0);
    await expect(page.getByText('Membership income')).toHaveCount(role === 'mentor' ? 1 : 0);
    await expect(page.getByText('Awaiting review')).toHaveCount(role === 'core' ? 1 : 0);
    await expect(page.getByRole('heading', { name: 'My work' })).toHaveCount(
      ['core', 'subcore', 'vp'].includes(role) ? 1 : 0,
    );
  });
}
