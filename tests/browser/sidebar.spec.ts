import { test, expect } from './fixtures';

test('desktop sidebar follows account permissions and marks the current page', async ({
  page,
  api,
}) => {
  api.role = 'member';
  await page.goto('/dashboard');
  const nav = page.getByRole('navigation', { name: 'Member navigation' });
  await expect(nav).toBeVisible();
  await expect(nav.locator('[aria-current=page]')).toHaveText('Dashboard');
  await expect(nav.getByText('President settings')).toHaveCount(0);
  await nav.getByText('Member ID').click();
  await expect(nav.locator('[aria-current=page]')).toHaveText('Member ID');
  api.role = 'president';
  await page.reload();
  await nav.getByText('President settings').click();
  await expect(page.getByRole('heading', { name: 'President settings' })).toBeVisible();
  await expect(nav.locator('[aria-current=page]')).toHaveText('President settings');
});

test('mobile drawer supports escape, focus return and link navigation', async ({ page, api }) => {
  api.role = 'president';
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Test Student' })).toBeVisible();
  const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
  const drawer = page.getByRole('dialog', { name: 'Navigation' });
  await menu.click();
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  await drawer.getByText('President settings').click();
  await expect(drawer).toBeHidden();
  await expect(page).toHaveURL(/\/admin\/settings$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('web version returns only release and short commit', async ({ request }) => {
  const response = await request.get('/version');
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toContain('no-store');
  const data = await response.json();
  expect(Object.keys(data).sort()).toEqual(['commit', 'version']);
  expect(data.commit).toMatch(/^[a-f0-9]{12}$/);
  if (data.version !== null) expect(data.version).toMatch(/^v\d{4}\.(0[1-9]|1[0-2])\.[1-9]\d*$/);
});

test('logo leads back to the public site with a Dashboard return link', async ({ page, api }) => {
  api.role = 'president';
  await page.goto('/dashboard');
  await expect(
    page.getByRole('navigation', { name: 'Member navigation' }).getByText('Explore'),
  ).toHaveCount(0);
  await page.locator('a[href="/"]:visible').first().click();
  await expect(page).toHaveURL('/');
  await page.getByRole('link', { name: 'Dashboard', exact: true }).first().click();
  await expect(page).toHaveURL('/dashboard');
});
