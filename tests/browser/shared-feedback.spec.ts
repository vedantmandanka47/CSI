import { test, expect, password } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
});

test('auth headings have no bar and password controls stay inside the field', async ({ page }) => {
  for (const route of [
    '/login',
    '/register',
    '/reset-password#token=fixture-reset',
    '/forgot-password',
    '/verify-email',
  ]) {
    await page.goto(route);
    const title = page.locator('main h1').first();
    await expect(title).toBeVisible();
    expect(await title.evaluate((el) => getComputedStyle(el, '::before').content)).toBe('none');
    const eyes = page.locator('form button[aria-controls]');
    const count =
      route === '/login' ? 1 : route.startsWith('/reset-password') || route === '/register' ? 2 : 0;
    await expect(eyes).toHaveCount(count);
    for (const eye of await eyes.all()) {
      await eye.hover();
      const edges = await eye.evaluate((button) => {
        const input = document.getElementById(button.getAttribute('aria-controls')!)!;
        const field = input.getBoundingClientRect();
        const icon = button.getBoundingClientRect();
        return [
          icon.top - field.top,
          field.bottom - icon.bottom,
          field.right - icon.right,
          parseFloat(getComputedStyle(input).borderRadius) -
            parseFloat(getComputedStyle(button).borderRadius),
        ];
      });
      expect(edges).toEqual([6, 6, 6, 6]);
      await eye.focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      await expect(eye).toBeFocused();
      await expect(eye).toHaveCSS('outline-offset', '1px');
    }
  }
});

test('sign in retains its pill through a pointer press, loading and retry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/auth/login', async (route) => {
    await pending;
    await route.fallback();
  });
  await page.goto('/login');
  await page.fill('#email', 'unknown@example.test');
  await page.fill('#password', password);
  const submit = page.locator('button[type="submit"]');
  const position = await submit.boundingBox();
  const pill = () => expect(submit).toHaveCSS('border-radius', '9999px');
  await submit.focus();
  await pill();
  await submit.hover();
  await pill();
  await page.mouse.down();
  await pill();
  await expect(submit).toHaveCSS('scale', '0.97');
  await expect(submit).toHaveCSS('transform', 'none');
  await page.mouse.up();
  try {
    await expect(submit).toBeDisabled();
    await pill();
  } finally {
    release();
  }
  await expect(page.getByText('Invalid credentials')).toBeVisible();
  await expect.poll(() => submit.boundingBox()).toEqual(position);
  await pill();
});

test('the code scene pauses outside the viewport and becomes still for reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const svg = page.locator('.code-scene[data-ready]');
  await expect(svg).toBeVisible();
  const running = () =>
    svg.evaluate(
      (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
    );
  await expect.poll(running).toBeGreaterThan(0);
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  );
  await expect.poll(running).toBe(0);
  await svg.scrollIntoViewIfNeeded();
  await expect.poll(running).toBeGreaterThan(0);
  // Headless Chromium keeps background pages visible. Exercise the visibility handler explicitly.
  const simulateHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await simulateHidden(true);
  await expect.poll(running).toBe(0);
  await simulateHidden(false);
  await expect.poll(running).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(running).toBe(0);
  await expect(svg.locator('[data-layer="plane"]')).toHaveCSS('opacity', '1');
  await expect(svg.locator('[data-layer="behind"]')).toHaveCSS('opacity', '0');
});
