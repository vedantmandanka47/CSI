import { test, expect } from './fixtures';

test.use({ reducedMotion: 'no-preference' });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
});

for (const route of [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password#token=fixture-reset',
]) {
  for (const width of [768, 1440]) {
    test(
      'Profile art stays independent of the form on ' + route + ' at ' + width,
      async ({ page }) => {
        await page.setViewportSize({ width, height: 940 });
        await page.goto(route);
        const art = page.locator('.account-art[data-ready]');
        const reset = route.startsWith('/reset-password');
        const layers = reset ? 6 : 7;
        const field = page.locator(reset ? '#newPassword' : '#email');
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
        await expect.poll(floating).toBe(layers);
        await expect
          .poll(() => art.evaluate((el) => el.getAnimations({ subtree: true }).length))
          .toBe(layers);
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
        await expect.poll(floating).toBe(layers);
        if (width === 768) {
          await page.setViewportSize({ width, height: 420 });
          await page.evaluate(() =>
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
          );
          await expect.poll(floating).toBe(0);
          await art.scrollIntoViewIfNeeded();
          await expect.poll(floating).toBe(layers);
        }
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect
          .poll(() => art.evaluate((el) => el.getAnimations({ subtree: true }).length))
          .toBe(0);
        await expect(art).toHaveCSS('opacity', '1');
        await expect(art.locator('[data-part="front"]')).toHaveCSS('transform', 'none');
      },
    );
  }
}

test('registration keeps a still phone header and pauses when resized back to a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/register');
  const svg = page.locator('.account-art');
  await expect(svg).toBeHidden();
  const running = () =>
    svg.evaluate(
      (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
    );
  await page.locator('#fullName').fill('Test Student');
  expect(await running()).toBe(0);
  await page.setViewportSize({ width: 820, height: 1000 });
  await expect.poll(running).toBeGreaterThan(0);
  const timings = await svg.evaluate((el) =>
    Object.fromEntries(
      Array.from(el.querySelectorAll('[data-part]')).map((part) => {
        const first = part
          .getAnimations()
          .find((a) => a.effect?.getTiming().iterations === 1)
          ?.effect?.getComputedTiming();
        return [part.getAttribute('data-part'), first?.delay];
      }),
    ),
  );
  expect(timings.front).toBeLessThan(timings.portrait);
  expect(timings.portrait).toBeLessThan(timings.name);
  expect(timings.name).toBeLessThan(timings.detail);
  expect(timings.detail).toBeLessThan(timings.badge);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(running).toBe(0);
  await expect(page.locator('#fullName')).toHaveValue('Test Student');
});

test('other account illustrations stay still', async ({ page }) => {
  for (const path of ['/verify-email']) {
    await page.goto(path);
    const art = page.locator('.account-art');
    await expect(art).toBeVisible();
    expect(await art.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  }
});
