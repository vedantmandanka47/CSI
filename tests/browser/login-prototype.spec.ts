import { test, expect, email, password } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
  await page.goto('/login');
  await expect(page.locator('main')).toHaveCSS('animation-name', 'none');
});

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test('Login pointer feedback and keyboard interruption, ' + reducedMotion, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const toggle = page.locator('button[aria-controls="password"]');
    await toggle.hover();
    await page.mouse.down();
    if (reducedMotion === 'no-preference') {
      await expect(toggle).toHaveCSS('scale', '0.97');
    } else {
      await expect(toggle).toHaveCSS('scale', 'none');
    }
    await page.mouse.up();
    await expect(page.locator('#password')).toHaveAttribute('type', 'text');
    await page.keyboard.press('Space');
    await expect(page.locator('#password')).toHaveAttribute('type', 'password');
    await expect(toggle).toHaveCSS('transition-property', 'none');
    await expect(toggle).toHaveCSS('outline-style', 'solid');
    await expect(toggle).not.toHaveCSS('border-radius', '0px');
    await expect(page.locator('button[type=submit]')).toHaveCSS('text-decoration-line', 'none');
  });
}

test('Login shows success only after a confirmed retry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('#email').fill('unknown@example.test');
  await page.locator('#password').fill(password);
  const submit = page.locator('button[type=submit]');
  await submit.click();
  await expect(page.locator('main').getByRole('alert')).toContainText('Invalid credentials');
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveText('Sign in');
  await page.locator('#email').fill(email);
  await page.evaluate(() => {
    const button = document.querySelector('button[type=submit]')!;
    new MutationObserver(() => {
      if (button.textContent?.includes('Signed in')) sessionStorage.setItem('confirmed', 'yes');
    }).observe(button, { childList: true, subtree: true });
  });
  await submit.click();
  await expect(page).toHaveURL(/dashboard/);
  expect(await page.evaluate(() => sessionStorage.getItem('confirmed'))).toBe('yes');
});
