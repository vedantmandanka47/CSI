import { test, expect, password } from './fixtures';

test.use({ reducedMotion: 'no-preference' });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
});

test('missing link offers a recovery route and never submits', async ({ page, api }) => {
  await page.goto('/reset-password');
  await expect(page.getByText('This link is missing a reset token.')).toBeVisible();
  await expect(page.locator('form')).toHaveCount(0);
  await page.getByRole('link', { name: 'Request a new reset link' }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  expect(api.calls).not.toContain('POST /auth/reset-password');
});

test('expired link displays the API error without moving the form', async ({ page }) => {
  await page.route('**/api/auth/reset-password', async (route) => {
    expect(route.request().postDataJSON().token).toBe('fixture-expired');
    await route.fulfill({
      status: 400,
      json: {
        error: { code: 'INVALID_TOKEN', message: 'Password reset token is invalid or expired' },
      },
    });
  });
  await page.goto('/reset-password#token=fixture-expired');
  await page.fill('#newPassword', password);
  await page.fill('#confirmPassword', password);
  const submit = page.getByRole('button', { name: 'Update password' });
  const box = await submit.boundingBox();
  await submit.click();
  await expect(page.getByText('Password reset token is invalid or expired')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Request a new reset link' })).toBeVisible();
  await expect(page.getByText('Password updated', { exact: true })).toHaveCount(0);
  expect(await submit.boundingBox()).toEqual(box);
});

test('reset validates, handles a service error and retries without replaying the lock', async ({
  page,
  api,
}) => {
  await page.goto('/reset-password#token=fixture-reset');
  const submit = page.getByRole('button', { name: 'Update password' });
  await expect(submit).toBeDisabled();
  const art = page.locator('.account-art[data-ready]');
  await expect(art).toBeVisible();
  await expect(art).toHaveAttribute('aria-hidden', 'true');
  await expect(art.locator('[data-part="front"] [data-part^="dot-"]')).toHaveCount(4);
  for (const id of ['newPassword', 'confirmPassword']) {
    const field = page.locator('#' + id);
    const toggle = page.locator('button[aria-controls="' + id + '"]');
    await toggle.click();
    await expect(field).toHaveAttribute('type', 'text');
    await toggle.press('Space');
    await expect(field).toHaveAttribute('type', 'password');
  }
  await page.fill('#newPassword', 'short');
  await expect(submit).toBeDisabled();
  await page.fill('#newPassword', password);
  await page.fill('#confirmPassword', 'different');
  const box = await submit.boundingBox();
  await submit.click();
  await expect(page.getByText('Passwords do not match')).toBeVisible();
  expect(await submit.boundingBox()).toEqual(box);
  expect(api.calls).not.toContain('POST /auth/reset-password');
  await page.fill('#confirmPassword', password);
  await page.route(
    '**/api/auth/reset-password',
    (route) =>
      route.fulfill({
        status: 503,
        json: { error: { code: 'UNAVAILABLE', message: 'Please try again later.' } },
      }),
    { times: 1 },
  );
  await submit.click();
  await expect(page.getByText('Please try again later.')).toBeVisible();
  await expect(submit).toBeEnabled();
  await expect(page.getByText('Password updated', { exact: true })).toHaveCount(0);
  const entrances = () =>
    art.evaluate(
      (el) =>
        el.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === 1)
          .length,
    );
  await expect.poll(entrances).toBe(0);
  await submit.click();
  await expect(page.getByText('Password updated', { exact: true })).toBeVisible();
  expect(await entrances()).toBe(0);
  await expect(page).toHaveURL(/\/login$/);
});
