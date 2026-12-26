import { test, expect } from './fixtures';

for (const motion of ['reduce', 'no-preference'] as const) {
  test('session intro with ' + motion, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) => {
        if (e.disposition === 'enforce')
          document.documentElement.dataset.cspFailure = e.violatedDirective;
      });
      window.addEventListener(
        'csi:done',
        () => (document.documentElement.dataset.introComplete = 'yes'),
      );
    });
    await page.goto('/');
    const intro = page.locator('#csi-preloader');
    await expect(intro).toBeVisible();
    await expect(intro.locator('[data-part="shapes"] svg')).toHaveCount(4);
    await expect(page.locator('html')).toHaveAttribute('data-intro-complete', 'yes', {
      timeout: 9000,
    });
    await expect(intro).toBeHidden();
    expect(await page.locator('html').getAttribute('data-csp-failure')).toBeNull();
    await page.reload();
    await page
      .waitForResponse((r) => r.url().includes('/api/auth/me'), { timeout: 1500 })
      .catch(() => undefined);
    await expect(intro).toBeHidden();
  });
}
test('intro fails open if animation frames stop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
  });
  await page.goto('/about');
  const intro = page.locator('#csi-preloader');
  await expect(intro).toBeVisible();
  await expect(intro).toBeHidden({ timeout: 12000 });
});
