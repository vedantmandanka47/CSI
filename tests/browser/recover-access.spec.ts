import { test, expect, email } from './fixtures';

test.use({ reducedMotion: 'no-preference' });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
});

test('recovery rejects invalid input, keeps the form still and retries with backup selected', async ({
  page,
}) => {
  const requests: boolean[] = [];
  await page.route('**/api/auth/forgot-password', async (route) => {
    requests.push(route.request().postDataJSON().use_backup);
    await route.fallback();
  });
  await page.goto('/forgot-password');
  const field = page.getByRole('textbox', { name: 'Primary email' });
  const send = page.getByRole('button', { name: 'Send reset link' });
  await send.click();
  await expect(field).toBeFocused();
  await field.fill('not-an-address');
  await send.click();
  expect(requests).toEqual([]);
  await field.fill('retry@example.test');
  const initial = await send.boundingBox();
  await send.click();
  await expect(page.getByText('Invalid email')).toBeVisible();
  expect(await send.boundingBox()).toEqual(initial);
  await expect(send).toBeEnabled();
  await field.fill(email);
  await page.getByRole('checkbox').check();
  await field.press('Enter');
  await expect(page.getByText('Check your inbox', { exact: true })).toBeVisible();
  expect(requests).toEqual([false, true]);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(field).toHaveValue(email);
  await page.getByRole('checkbox').uncheck();
  await send.click();
  await expect(page.getByText('Check your inbox', { exact: true })).toBeVisible();
  expect(requests).toEqual([false, true, false]);
  await page.getByRole('status').getByRole('link', { name: 'Back to sign in' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('phone recovery starts without an active illustration, including after resizing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/forgot-password');
  const art = page.locator('.account-art');
  const running = () =>
    art.evaluate(
      (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
    );
  await page.getByRole('textbox', { name: 'Primary email' }).fill(email);
  await expect(art).toBeHidden();
  expect(await running()).toBe(0);
  await page.setViewportSize({ width: 820, height: 1080 });
  await expect.poll(running).toBeGreaterThan(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(running).toBe(0);
  await expect(art).toBeHidden();
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByText('Check your inbox', { exact: true })).toBeVisible();
});
