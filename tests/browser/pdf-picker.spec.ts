import { test, expect } from './fixtures';
for (const theme of ['light', 'dark'] as const)
  test('PDF picker ' + theme, async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
    await page.emulateMedia({ colorScheme: theme });
    await page.setViewportSize({ width: theme === 'light' ? 1440 : 390, height: 900 });
    await page.goto('/verify');
    await page.evaluate(() => document.fonts.ready);
    const file = page.getByLabel('Signed certificate PDF');
    const form = page.locator('form').first();
    await form.screenshot({ path: 'test-results/pdf-' + theme + '.png' });
    await page.keyboard.press('Tab');
    await file.focus();
    await expect(file.locator('+ div')).toHaveCSS('outline-style', 'solid');
    await form.screenshot({ path: 'test-results/pdf-' + theme + '-focus.png' });
    const chooser = page.waitForEvent('filechooser');
    await file.click();
    await (
      await chooser
    ).setFiles({
      name: 'Certificate-of-participation-CSI-student-branch-2026.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('fixture'),
    });
    await expect(page.getByText('Change PDF')).toBeVisible();
    await expect(page.locator('bdi')).toHaveText(
      'Certificate-of-participation-CSI-student-branch-2026.pdf',
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await form.screenshot({ path: 'test-results/pdf-' + theme + '-selected.png' });
    await file.setInputFiles({
      name: 'replacement.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('fixture'),
    });
    await expect(page.locator('bdi')).toHaveText('replacement.pdf');
  });
