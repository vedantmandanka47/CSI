import { test, expect } from './fixtures';

test.use({ reducedMotion: 'no-preference' });

test('Home cues once after the original intro, with no animation on reload', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('animationstart', (event) => {
      if (event.animationName === 'home-trace') {
        const root = document.documentElement;
        root.dataset.cue = document.querySelector('#csi-preloader[hidden]') ? 'after' : 'during';
        root.dataset.duration = getComputedStyle(event.target as Element).animationDuration;
      }
    });
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-cue', 'after', { timeout: 10000 });
  await expect(page.locator('html')).toHaveAttribute('data-duration', '0.48s');
  await expect(page.locator('#hero[data-enter]')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#hero .md-action').first()).toBeVisible();
  await page.waitForTimeout(600);
  expect(await page.locator('html').getAttribute('data-cue')).toBeNull();
});

test('Home pointer feedback preserves shape, stays flat, and ends on cancellation', async ({
  page,
}) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
  await page.goto('/');
  const button = page.locator('#hero a[href="/register"]');
  await button.hover();
  await expect(button).toHaveCSS('transform', 'none');
  await expect(button).toHaveCSS('border-radius', '9999px');
  await page.mouse.down();
  await expect(button).toHaveCSS('transform', 'matrix(0.97, 0, 0, 0.97, 0, 0)');
  await expect(button).toHaveCSS('border-radius', '9999px');
  await page.mouse.move(1, 1);
  await page.mouse.up();
  await expect(button).toHaveCSS('transform', 'none');
  for (const selector of [
    '#hero a[href="/login"]',
    '#events a[download]',
    '#events a[href*="past"]',
    '#team a[href="/team"]',
  ]) {
    const link = page.locator(selector).first();
    await link.hover();
    await expect(link).toHaveCSS('text-decoration-line', 'none');
    await expect(link).not.toHaveCSS('border-radius', '0px');
  }
});

for (const mode of ['reduce', 'no-preference'] as const) {
  test('Home FAQ and menu respect keyboard and ' + mode, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: mode });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
    await page.goto('/');
    await page.locator('#hero .md-action').first().waitFor();
    const summary = page.locator('summary').first();
    const more = page.getByRole('button', { name: 'Toggle navigation menu' });
    const menu = page.locator('#compact-navigation');
    await more.press('Enter');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveCSS('transition-property', 'none');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(more).toBeFocused();
    await summary.press('Enter');
    await expect(summary).toHaveCSS('outline-style', 'solid');
    await expect(summary).not.toHaveCSS('border-radius', '0px');
    await expect(summary.locator('[aria-hidden]')).toHaveCSS('transition-property', 'none');
    await summary.press('Space');
    await expect(page.locator('details[open]')).toHaveCount(0);
    await more.click();
    await expect(menu).toBeVisible();
    await expect(menu).toHaveCSS(
      'transition-property',
      mode === 'reduce' ? 'none' : 'transform, opacity, display, overlay',
    );
    await page.mouse.click(8, 300);
    await expect(menu).toBeHidden();
    await summary.click();
    await expect(summary.locator('[aria-hidden]')).toHaveCSS(
      'transition-property',
      mode === 'reduce' ? 'none' : 'transform',
    );
    await summary.click();
    await expect(page.locator('details[open]')).toHaveCount(0);
    await expect(page.locator('#hero[data-enter]')).toHaveCount(0);
  });
}

test('Home responds to interruption and stays still after navigation in dark mode', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 820, height: 1000 });
  await page.addInitScript(() => {
    sessionStorage.setItem('csi:intro', '1');
    document.addEventListener('animationstart', (event) => {
      if (event.animationName !== 'home-trace') return;
      document.documentElement.dataset.cueStarted = 'yes';
      // Hold the entrance open so the cancellation check is independent of machine speed.
      for (const animation of document.getAnimations()) {
        if (animation instanceof CSSAnimation && animation.animationName.startsWith('home-'))
          animation.pause();
      }
    });
  });
  await page.goto('/');
  await expect(page.locator('#hero')).toHaveAttribute('data-enter', '');
  await page.keyboard.press('Tab');
  await expect(page.locator('#hero[data-enter]')).toHaveCount(0);
  await page.locator('.md-compact a[href="/team"]').click();
  await expect(page).toHaveURL(/\/team$/);
  await page.goBack();
  await expect(page.locator('#hero')).toBeVisible();
  await expect(page.locator('#hero[data-enter]')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const more = page.getByRole('button', { name: 'Toggle navigation menu' });
  await more.click();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
});
