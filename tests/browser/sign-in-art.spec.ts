import { test, expect } from './fixtures';

test.use({ reducedMotion: 'no-preference' });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
});

for (const width of [768, 1440]) {
  test('Sign in art stays independent of the form at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 940 });
    await page.goto('/login');
    const art = page.locator('.account-art[data-ready]');
    const field = page.locator('#email');
    await expect(art).toBeVisible();
    const position = await field.boundingBox();
    await field.fill('student@example.test');
    await expect(field).toHaveValue('student@example.test');
    const floating = () =>
      art.evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter(
              (a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity,
            ).length,
      );
    await expect.poll(floating).toBe(7);
    await expect
      .poll(() => art.evaluate((el) => el.getAnimations({ subtree: true }).length))
      .toBe(7);
    expect(await field.boundingBox()).toEqual(position);
    // Exercise visibility changes in headless Chromium.
    const hidden = (value: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { value, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      }, value);
    await hidden(true);
    await expect.poll(floating).toBe(0);
    await hidden(false);
    await expect.poll(floating).toBe(7);
    if (width === 768) {
      await page.setViewportSize({ width, height: 420 });
      await page.evaluate(() =>
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
      );
      await expect.poll(floating).toBe(0);
      await art.scrollIntoViewIfNeeded();
      await expect.poll(floating).toBe(7);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect
      .poll(() => art.evaluate((el) => el.getAnimations({ subtree: true }).length))
      .toBe(0);
    await expect(art).toHaveCSS('opacity', '1');
    await expect(art.locator('[data-part="front"]')).toHaveCSS('transform', 'none');
  });
}

test('other account illustrations stay still', async ({ page }) => {
  for (const path of ['/register', '/forgot-password', '/reset-password', '/verify-email']) {
    await page.goto(path);
    const art = page.locator('.account-art');
    await expect(art).toBeVisible();
    expect(await art.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  }
});
