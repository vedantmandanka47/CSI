import { test, expect } from './fixtures';

test.beforeEach(async ({ page, api }) => {
  api.role = 'member';
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.locator('#hero .md-action').first().waitFor();
});

test('pointer ink follows the press and motion preferences change live', async ({ page }) => {
  const action = page.locator('#hero .md-action').first();
  await action.hover({ position: { x: 20, y: 20 } });
  const result = await action.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    el.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        isPrimary: true,
        clientX: rect.left + 20,
        clientY: rect.top + 20,
      }),
    );
    const ink = el.querySelector<HTMLElement>('.motion-wave')!;
    ink.getAnimations()[0].pause();
    return [
      ink.offsetLeft + ink.offsetWidth / 2 + el.clientLeft,
      ink.offsetTop + ink.offsetHeight / 2 + el.clientTop,
    ];
  });
  for (const value of result) expect(Math.abs(value - 20)).toBeLessThan(1);
  await expect(action).toHaveCSS('transform', 'matrix(0.96, 0, 0, 0.96, 0, 0)');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.motion-clip')).toHaveCount(0);
  await expect(page.locator('.hero-shapes i').first()).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.hero-motion')).toBeHidden();
  await page.mouse.down();
  await expect(action).toHaveCSS('transform', 'none');
  await expect(page.locator('.motion-wave')).toHaveCount(0);
  await page.mouse.move(0, 0);
  await page.mouse.up();
});

test('Space centers ink and toggles the background without moving focus', async ({ page }) => {
  const toggle = page.getByRole('button', { name: 'Pause background motion' });
  await toggle.focus();
  await toggle.evaluate((el) => {
    el.addEventListener(
      'keydown',
      () => el.querySelector('.motion-wave')?.getAnimations()[0]?.pause(),
      { once: true },
    );
  });
  await page.keyboard.down('Space');
  const wave = toggle.locator('.motion-wave');
  await expect(wave).toHaveCount(1);
  const offset = await wave.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const button = el.closest('button')!.getBoundingClientRect();
    return Math.hypot(
      rect.x + rect.width / 2 - button.x - button.width / 2,
      rect.y + rect.height / 2 - button.y - button.height / 2,
    );
  });
  expect(offset).toBeLessThan(1);
  await page.keyboard.up('Space');
  const play = page.getByRole('button', { name: 'Play background motion' });
  await expect(play).toBeFocused();
  const shape = page.locator('.hero-shapes i').first();
  await expect(shape).toHaveCSS('animation-play-state', 'paused');
  await play.press('Enter');
  await expect(shape).toHaveCSS('animation-play-state', 'running');
});
