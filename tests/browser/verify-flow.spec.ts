import { test, expect, email } from './fixtures';

test.use({ reducedMotion: 'no-preference' });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
});

test('pending verification keeps the neutral badge until the page reports success', async ({
  page,
  api,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/auth/verify-email', async (route) => {
    await pending;
    await route.fallback();
  });
  await page.goto('/verify-email#token=fixture-verification');
  const badge = page.locator('.account-art [data-part="envelope"] [data-part="badge"]');
  const success = page.getByText('Email verified', { exact: true });
  try {
    await expect(page.getByText(/Verifying your link/)).toBeVisible();
    await expect(success).toHaveCount(0);
    await expect(page.locator('form')).toHaveCount(0);
    await expect(badge.locator('.lucide-at-sign')).toHaveCount(1);
    await expect(page.locator('.account-art .lucide-check')).toHaveCount(0);
    await expect.poll(() => badge.evaluate((el) => el.getAnimations().length)).toBe(0);
  } finally {
    release();
  }
  await expect(success).toBeVisible();
  await expect(badge.locator('.lucide-at-sign')).toHaveCount(1);
  expect(api.calls.filter((call) => call === 'POST /auth/verify-email')).toHaveLength(1);
  await expect(page).toHaveURL(/\/login$/, { timeout: 9000 });
});

for (const [token, message] of [
  ['fixture-expired', 'Verification token is invalid or expired'],
  ['fixture-invalid', 'Invalid verification token'],
] as const) {
  test('unusable link offers resend without showing success ' + token, async ({ page }) => {
    await page.goto('/verify-email#token=' + token);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await expect(page.getByText('Email verified', { exact: true })).toHaveCount(0);
    await expect(page.locator('.account-art .lucide-at-sign')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Resend verification link' })).toBeEnabled();
    await page.getByRole('link', { name: 'Back to sign in' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
}

test('phone resend validates, recovers from an error and does not claim verification', async ({
  page,
  api,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/verify-email');
  const field = page.getByRole('textbox', { name: 'Email' });
  const button = page.getByRole('button', { name: 'Resend verification link' });
  await expect(page.locator('.account-art')).toBeHidden();
  await button.click();
  await expect(field).toBeFocused();
  await field.fill('invalid');
  await button.click();
  expect(api.calls).not.toContain('POST /auth/resend-verification');
  await field.fill('retry@example.test');
  const box = await button.boundingBox();
  await button.click();
  await expect(page.getByText('Invalid email', { exact: true })).toBeVisible();
  expect(await button.boundingBox()).toEqual(box);
  await field.fill(email);
  await field.press('Enter');
  await expect(page.getByText(/If verification is pending/)).toBeVisible();
  await expect(page.getByText('Email verified', { exact: true })).toHaveCount(0);
  expect(api.calls.filter((call) => call === 'POST /auth/resend-verification')).toHaveLength(2);
  expect(api.calls).not.toContain('POST /auth/verify-email');
});
