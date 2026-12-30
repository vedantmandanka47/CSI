import { test, expect } from './fixtures';
for (const route of [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password#token=fixture-reset',
  '/verify-email',
]) {
  test(route + ' compact and desktop widths, dark and reduced on load', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto(route);
    for (const width of [320, 360, 390, 767, 768, 1023, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const art = page.locator('.account-art');
      if (width < 768) {
        await expect(art).toBeHidden();
        await expect(page.locator('header a')).toHaveCount(2);
        await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
      } else {
        await expect(art).toBeVisible();
        await expect(art).toHaveCSS('opacity', '1');
      }
      expect(await art.evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      if (width >= 768 && width < 1024) {
        const rect = await art.boundingBox();
        const first = await page.locator('header a').first().boundingBox();
        const last = await page.locator('header a').last().boundingBox();
        expect(first!.x + first!.width).toBeLessThanOrEqual(rect!.x + 1);
        expect(last!.x).toBeGreaterThanOrEqual(rect!.x + rect!.width - 1);
      }
    }
  });
}
test('normal intro releases Sign in artwork', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/login');
  await expect(page.locator('.account-art[data-ready]')).toBeVisible({ timeout: 12000 });
  await expect(page.locator('#csi-preloader')).toBeHidden();
});
