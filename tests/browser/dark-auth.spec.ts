import { test, expect } from './fixtures';
test('dark mode auth links use the theme foreground', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const path of ['/reset-password', '/forgot-password', '/login', '/register']) {
    await page.goto(path);
    const link = page.locator('main a.underline.underline-offset-4').last();
    await expect(link).toBeVisible();
    const contrast = await link.evaluate((element) => {
      const ctx = document.createElement('canvas').getContext('2d')!;
      function luminance(color: string) {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (value) => {
          const n = value / 255;
          return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      let parent: Element = element;
      while (
        parent.parentElement &&
        getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)'
      )
        parent = parent.parentElement;
      return (
        (luminance(getComputedStyle(element).color) + 0.05) /
        (luminance(getComputedStyle(parent).backgroundColor) + 0.05)
      );
    });
    expect(contrast, path).toBeGreaterThanOrEqual(4.5);
    if (path === '/reset-password') await page.screenshot({ path: 'test-results/dark-auth.png' });
  }
});
