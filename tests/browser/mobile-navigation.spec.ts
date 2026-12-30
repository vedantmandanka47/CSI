import { test, expect } from './fixtures';

for (const width of [360, 390, 430]) {
  test.describe('Mobile menu ' + width, () => {
    const height = width === 360 ? 568 : 844;
    test.use({ viewport: { width, height }, hasTouch: true, reducedMotion: 'no-preference' });
    test('signed-out visitors can open the same drawer', async ({ page }) => {
      await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
      await page.goto('/');
      const trigger = page.getByRole('button', { name: 'Toggle navigation menu' });
      await trigger.tap();
      const dialog = page.getByRole('dialog', { name: 'Navigation' });
      await expect(dialog.getByRole('link', { name: 'Sign in' })).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Close navigation' })).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    });
    test('right drawer on Dashboard and public Home', async ({ page, api }) => {
      api.role = 'president';
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.name));
      await page.addInitScript(() => {
        sessionStorage.setItem('csi:intro', '1');
        document.addEventListener('transitionrun', (event) => {
          const el = event.target as HTMLElement;
          if (!el.classList.contains('mobile-navigation') || event.propertyName !== 'transform')
            return;
          const frames = el
            .getAnimations()
            .find((a) => a instanceof CSSTransition && a.transitionProperty === 'transform')
            ?.effect as KeyframeEffect;
          if (!frames) return;
          el.dataset[el.hasAttribute('open') ? 'openMs' : 'closeMs'] = String(
            frames.getTiming().duration,
          );
          const moving = frames
            .getKeyframes()
            .map((f) => Number.parseFloat(String(f.transform).split('(')[1]!));
          el.dataset[el.hasAttribute('open') ? 'enter' : 'exit'] = moving.join(',');
        });
      });
      const wait = (ms: number) => page.waitForTimeout(ms);

      await page.goto('/dashboard');
      await expect(page.getByRole('link', { name: 'Show member ID' })).toBeVisible();
      const doc = await page.evaluateHandle(() => document);
      for (const id of ['member-drawer', 'compact-navigation']) {
        const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
        const dialog = page.locator('#' + id);

        const origin = (await menu.boundingBox())!;
        await expect(page.locator('.md-compact > :last-child')).toHaveAccessibleName(
          'Toggle navigation menu',
        );
        await expect(menu).toHaveText('More');
        expect(origin.x + origin.width).toBeGreaterThan(width - 12);
        expect(origin.y + origin.height).toBeGreaterThan(height - 24);

        await menu.tap();
        await expect(dialog).toBeVisible();
        await wait(350);
        if (id === 'member-drawer') {
          const signOut = dialog.getByRole('button', { name: 'Sign Out' });
          await expect(signOut).toBeInViewport({ ratio: 1 });
          const signBox = (await signOut.boundingBox())!;
          expect(signBox.y + signBox.height).toBeLessThanOrEqual(height);
          expect((await dialog.getByRole('navigation').boundingBox())!.y).toBeLessThan(signBox.y);
          const list = dialog.getByRole('navigation');
          await list.evaluate((el) => {
            el.scrollTop = el.scrollHeight;
          });
          await expect(list.getByRole('link', { name: 'Service health' })).toBeInViewport();
          if (height === 568) expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
          await signOut.click({ trial: true });
        }
        await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
        const scroll = await page.evaluate(() => scrollY);
        await page.mouse.move(8, 300);
        await page.mouse.wheel(0, 400);
        await wait(120);
        expect(await page.evaluate(() => scrollY)).toBe(scroll);
        const box = (await dialog.boundingBox())!;
        expect(Math.abs(box.x + box.width - width)).toBeLessThan(1);
        await page.touchscreen.tap(8, 300);
        await expect(dialog).toBeHidden();
        await expect(menu).toBeFocused();
        await expect(dialog).toHaveAttribute('data-open-ms', '250');
        await expect(dialog).toHaveAttribute('data-close-ms', '180');
        const enter = (await dialog.getAttribute('data-enter'))?.split(',').map(Number);
        const exit = (await dialog.getAttribute('data-exit'))?.split(',').map(Number);
        expect(enter?.[0]).toBe(100);
        expect(enter?.[1]).toBe(0);
        expect(exit?.[0]).toBe(0);
        expect(exit?.[1]).toBe(100);
        await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');

        await menu.tap();
        await wait(300);
        await page.touchscreen.tap(8, 300);
        await expect(dialog).toBeHidden();
        await expect(menu).toBeFocused();
        await menu.press('Enter');
        await expect(dialog).toHaveCSS('transition-property', 'none');
        await page.keyboard.press('Escape');
        await expect(menu).toBeFocused();
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await menu.tap();
        await expect(dialog).toHaveCSS('transition-property', 'none');
        await page.touchscreen.tap(8, 300);
        await expect(dialog).toBeHidden();
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        if (id === 'member-drawer') {
          await page.locator('.md-top a[href="/"]').tap();
          await expect(page).toHaveURL('/');
          await expect(page.locator('#hero')).toBeVisible();
        } else {
          await page.locator('.md-top a[href="/dashboard"]').tap();
          await expect(page.getByRole('link', { name: 'Show member ID' })).toBeVisible();
        }
        expect(await doc.evaluate((d) => d === document)).toBe(true);
        await expect(page.locator('#csi-preloader')).toBeHidden();
      }
      expect(errors).toEqual([]);
    });
  });
}
