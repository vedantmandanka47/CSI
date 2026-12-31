import { test, expect } from './fixtures';

test('member ID and dashboard fit a phone, restricted content stays hidden', async ({
  page,
  api,
}) => {
  api.role = 'member';
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/dashboard');
  await expect(page.getByText('No upcoming registrations')).toBeVisible();
  await page.goto('/id-card');
  const qr = page.getByAltText('Rotating membership QR code for attendance');
  await expect(qr).toBeVisible();
  await expect
    .poll(() => qr.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goto('/workspaces/tech');
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Committee access required',
  );
  await page.goto('/admin/members');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('You do not have access');
  expect(api.calls).not.toContain('GET /admin/members/applications');
});

test('committee member reaches the assigned workspace but cannot manage membership', async ({
  page,
  api,
}) => {
  api.role = 'committee';
  await page.goto('/workspaces');
  await expect(page).toHaveURL(/\/workspaces\/tech$/);
  await expect(page.getByRole('heading', { name: 'Technology' })).toBeVisible();
  await page.getByRole('button', { name: 'Tasks', exact: true }).click();
  await expect(page.getByRole('button', { name: 'New task' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Guides' }).click();
  await expect(page.getByLabel('Search guides')).toBeVisible();
  await expect(page.getByRole('button', { name: 'New guide' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Submissions' }).click();
  await page.getByRole('button', { name: 'New submission' }).click();
  await page.getByLabel('Markdown', { exact: true }).fill('## Committee draft');
  await expect(page.getByRole('heading', { name: 'Committee draft' })).toBeVisible();
  await page.getByRole('button', { name: 'Operations' }).click();
  await expect(page.getByRole('heading', { name: 'Your permissions' })).toBeVisible();
  await expect(page.locator('main a[href="/admin/members"]')).toHaveCount(0);
  await page.goto('/admin/members');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('You do not have access');
});

test('President reviews a pending application in a keyboard dismissible dialog', async ({
  page,
  api,
}) => {
  api.role = 'president';
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/admin/members');
  const approve = page.getByRole('button', { name: 'Approve', exact: true });
  await approve.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(dialog.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(approve).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('mobile menu restores focus and skip link bypasses the header', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/verify');
  await expect(page.getByLabel('Signed certificate PDF')).toBeAttached();
  const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
  await page.keyboard.press('Tab');
  await expect(page.getByText('Skip to main content')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Signed certificate PDF')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Verify PDF' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Verification code')).toBeFocused();
  await menu.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('#compact-navigation a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

for (const width of [360, 1440]) {
  test('calendar reference at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
    // The first-visit animation has its own tests. Capture the settled calendar here.
    await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
    await page.goto('/events');
    await expect(page.getByRole('heading', { name: 'Robotics lab' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await expect(page).toHaveScreenshot('calendar-' + width + '.png', {
      animations: 'disabled',
      maxDiffPixelRatio: 0.015,
    });
  });
}

test('only the President loads settings and previews a change before applying it', async ({
  page,
  api,
}) => {
  api.role = 'vp';
  await page.goto('/admin/settings');
  await expect(page.getByText('You do not have access to this page.')).toBeVisible();
  expect(api.calls).not.toContain('GET /admin/settings');
  api.role = 'president';
  await page.setViewportSize({ width: 360, height: 780 });
  await page.reload();
  await page.getByRole('button', { name: 'Committees', exact: true }).click();
  await page.getByLabel('Workspace', { exact: true }).selectOption({ label: 'Technology' });
  await page.getByLabel('Reason for change').fill('Pause submissions');
  await page.getByRole('button', { name: 'Disable', exact: true }).first().click();
  await expect(page.getByText('Technology · uploads disabled')).toBeVisible();
  expect(api.calls).not.toContain('POST /admin/settings/apply');
  await page.getByRole('button', { name: 'Apply changes' }).click();
  await expect(page.getByText('Revision 1', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
