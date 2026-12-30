import { test, expect } from './fixtures';

for (const width of [1440, 390]) {
  test.describe('Dashboard ' + width, () => {
    test.use({
      viewport: { width, height: width === 390 ? 844 : 940 },
      reducedMotion: 'no-preference',
    });
    test('member navigation moves only the indicator, and the logo round trip remains usable', async ({
      page,
      api,
    }) => {
      api.role = 'member';
      await page.addInitScript(() => {
        sessionStorage.setItem('csi:intro', '1');
        new MutationObserver((records) => {
          for (const record of records) {
            const target = record.target as HTMLElement;
            if (!target.hasAttribute('data-moving')) continue;
            const slide = target
              .getAnimations({ subtree: true })
              .find((a) => (a.effect as KeyframeEffect)?.pseudoElement === '::before');
            if (slide)
              document.documentElement.dataset.slide = String(slide.effect?.getTiming().duration);
          }
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-moving'] });
      });
      await page.goto('/dashboard');
      const button = page.getByRole('link', { name: 'Show member ID' });
      await expect(button).toBeVisible();
      await button.hover();
      await expect(button).toHaveCSS('text-decoration-line', 'none');
      await page.mouse.down();
      await expect(button).toHaveCSS('transform', 'matrix(0.97, 0, 0, 0.97, 0, 0)');
      await page.mouse.up();
      await expect(page).toHaveURL('/id-card');
      await expect(page.locator('html')).toHaveAttribute('data-slide', '180');
      const nav = page.locator(width === 390 ? '.md-compact' : '.md-drawer');
      await nav.locator('a[href="/dashboard"]').click();
      const originalDocument = await page.evaluateHandle(() => {
        const loader = document.querySelector('#csi-preloader')!;
        new MutationObserver(() => (document.documentElement.dataset.replayed = 'yes')).observe(
          loader,
          { attributes: true, attributeFilter: ['hidden'] },
        );
        return document;
      });
      for (let i = 0; i < 3; i++) {
        await expect(button).toBeVisible();
        await page.getByRole('link', { name: 'CSI GCET SB', exact: true }).first().click();
        await expect(page).toHaveURL('/');
        await expect(page.locator('#hero')).toBeVisible();
        await page.getByRole('link', { name: 'Dashboard', exact: true }).first().click();
        await expect(page).toHaveURL('/dashboard');
        expect(await originalDocument.evaluate((original) => original === document)).toBe(true);
        await expect(page.locator('#csi-preloader')).toBeHidden();
        expect(await page.locator('html').getAttribute('data-replayed')).toBeNull();
      }
      await expect(button).toBeVisible();
    });
    test('keyboard and reduced motion keep feedback instant', async ({ page, api }) => {
      api.role = 'president';
      await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
      await page.goto('/dashboard');
      const button = page.getByRole('link', { name: 'Show member ID' });
      await expect(button).toBeVisible();
      await button.focus();
      await page.keyboard.down('Space');
      await expect(button).toHaveCSS('transform', 'none');
      await page.keyboard.up('Space');
      if (width === 390) {
        const toggle = page.getByRole('button', { name: 'Toggle navigation menu' });
        await toggle.press('Enter');
        const drawer = page.getByRole('dialog', { name: 'Navigation' });
        await expect(drawer).toHaveCSS('transform', 'none');
        await page.keyboard.press('Escape');
        await expect(toggle).toBeFocused();
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await button.hover();
      await page.mouse.down();
      await expect(button).toHaveCSS('transform', 'none');
      await page.mouse.up();
      await expect(page).toHaveURL('/id-card');
    });
  });
}

test('Dashboard touch drawer opens and closes from the edge and returns focus', async ({
  page,
  api,
}) => {
  api.role = 'president';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    sessionStorage.setItem('csi:intro', '1');
    document.addEventListener('transitionend', (event) => {
      const element = event.target as HTMLElement;
      if (element.id === 'member-drawer' && event.propertyName === 'transform') {
        document.documentElement.dataset.drawer = String(event.elapsedTime);
      }
      if (element.classList.contains('dashboard-ready') && event.propertyName === 'opacity') {
        document.documentElement.dataset.loaded = String(event.elapsedTime);
      }
    });
  });
  await page.goto('/dashboard');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-loaded', '0.18');
  const more = page.getByRole('button', { name: 'Toggle navigation menu' });
  await more.click();
  await expect(html).toHaveAttribute('data-drawer', '0.25');
  await page.mouse.click(8, 300);
  await expect(html).toHaveAttribute('data-drawer', '0.18');
  await expect(more).toBeFocused();
  await expect(page.locator('.dashboard-ready').first()).toBeVisible();
});
