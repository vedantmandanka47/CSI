import { test, expect } from './fixtures';

for (const width of [360, 390, 430]) {
  const height = width === 360 ? 568 : 844;
  test.describe('Drawer gestures ' + width, () => {
    test.use({ viewport: { width, height }, hasTouch: true, reducedMotion: 'no-preference' });
    test('touch drag, snap, flick, scroll and outside tap on both menus', async ({
      page,
      api,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'Uses Chromium touch input');
      test.setTimeout(60000);
      api.role = 'president';
      await page.addInitScript(() => {
        sessionStorage.setItem('csi:intro', '1');
        document.addEventListener(
          'click',
          (event) => {
            const el = event.target as Element;
            if (el.closest('dialog a,dialog button'))
              document.documentElement.dataset.accidental = 'yes';
            if (el.closest('.md-compact a')) document.documentElement.dataset.behind = 'yes';
          },
          true,
        );
      });
      const touch = await page.context().newCDPSession(page);
      const wait = (ms: number) => page.waitForTimeout(ms);
      async function drag(x: number, y: number, dx: number, dy = 0, fast = false) {
        // Specify the gesture time so concurrent video encoding cannot slow the simulated flick.
        const started = Date.now() / 1000;
        const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', t: number) =>
          touch.send('Input.dispatchTouchEvent', {
            type,
            timestamp: fast ? started + (type === 'touchEnd' ? 0.11 : 0.085 * t) : undefined,
            touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx * t, y: y + dy * t, id: 1 }],
          });
        await send('touchStart', 0);
        const count = fast ? 2 : 10;
        for (let i = 1; i <= count; i++) {
          await send('touchMove', i / count);
          if (!fast) await wait(22);
        }
        if (!fast) await wait(120);
        return () => send('touchEnd', 1);
      }
      for (const path of ['/dashboard', '/']) {
        await page.goto(path);
        await expect(
          page.locator(path === '/' ? '#main-content #hero' : '.member-profile'),
        ).toBeVisible();
        const trigger = page.getByRole('button', { name: 'Toggle navigation menu' });
        const drawer = page.locator('.mobile-navigation');
        const open = async () => {
          await wait(320);
          await trigger.tap();
          await expect(drawer).toBeVisible();
          await wait(440);
        };
        const checkClosed = async () => {
          await expect(drawer).toBeHidden();
          await expect(trigger).toBeFocused();
          await expect(page).toHaveURL(path);
          expect(await page.locator('html').getAttribute('data-accidental')).toBeNull();
          expect(await page.locator('html').getAttribute('data-behind')).toBeNull();
          await wait(220);
        };
        const scrim = () =>
          drawer.evaluate((el) => Number(getComputedStyle(el, '::backdrop').opacity));
        await open();
        const box = (await drawer.boundingBox())!;
        const start = box.x + 50;
        const link = (await drawer.locator('nav a').nth(1).boundingBox())!;
        const y = link.y + link.height / 2;
        const short = await drag(start, y, 60);
        expect((await drawer.boundingBox())!.x - box.x).toBeCloseTo(60, 0);
        expect(await scrim()).toBeCloseTo(1 - 60 / box.width, 1);
        await short();
        await expect(drawer).toHaveCSS('transition-duration', '0.18s, 0.18s, 0.18s, 0.18s');
        await wait(380);
        await expect(drawer).toBeVisible();
        expect((await drawer.boundingBox())!.x).toBeCloseTo(box.x, 0);
        expect(await scrim()).toBe(1);
        const left = await drag(start + 100, y, -80);
        expect((await drawer.boundingBox())!.x).toBeCloseTo(box.x, 0);
        await left();
        const full = await drag(start, y, 180);
        expect(await scrim()).toBeCloseTo(1 - 180 / box.width, 1);
        await full();
        await checkClosed();
        await open();
        const flick = await drag(start, y, 82, 0, true);
        await flick();
        await checkClosed();
        await open();
        const list = drawer.locator('.member-scroll');
        const signout = drawer.getByRole('button', { name: 'Sign Out' });
        const footer = await drawer.getByRole('group', { name: 'Color theme' }).boundingBox();
        const vertical = await drag(start + 55, Math.min(320, height - 220), 6, -150);
        await vertical();
        await wait(350);
        if (path === '/dashboard') {
          expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
          await expect(signout).toBeInViewport({ ratio: 1 });
        }
        expect(await drawer.getByRole('group', { name: 'Color theme' }).boundingBox()).toEqual(
          footer,
        );
        expect((await drawer.boundingBox())!.x).toBeCloseTo(box.x, 0);
        const theme = (await drawer.getByRole('button', { name: 'system theme' }).boundingBox())!;
        const buttonSwipe = await drag(theme.x + 20, theme.y + 20, 54);
        await buttonSwipe();
        await wait(340);
        await expect(drawer).toBeVisible();
        // The first quick link is under this point on the scrim.
        const behind = (await page.locator('.md-compact a').first().boundingBox())!;
        expect(20).toBeLessThan(box.x);
        await page.touchscreen.tap(20, behind.y + behind.height / 2);
        await checkClosed();
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open();
        const reduced = await drag(start, y, 58);
        expect((await drawer.boundingBox())!.x - box.x).toBeCloseTo(58, 0);
        await reduced();
        expect((await drawer.boundingBox())!.x).toBeCloseTo(box.x, 0);
        await page.keyboard.press('Escape');
        await checkClosed();
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      }
    });
  });
}
