import { test, expect } from './fixtures';

for (const width of [360, 1440]) {
  test('Receipt picker selection and form reset at ' + width, async ({ page, api }) => {
    api.role = 'treasurer';
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: width === 360 ? 'dark' : 'light' });
    await page.addInitScript(() => sessionStorage.setItem('csi:intro', '1'));
    await page.goto('/admin/finance');
    await page.getByRole('button', { name: 'New other income' }).click();
    const dialog = page.getByRole('dialog');
    const input = dialog.getByLabel('Receipt', { exact: true });
    await expect(input).toHaveCSS('opacity', '0');
    await expect(dialog.getByText('Choose file')).toBeVisible();
    await expect(input).toHaveAttribute('accept', '.pdf,.png,.jpg,.jpeg');
    await dialog.screenshot({ path: 'test-results/upload-review/receipt-' + width + '.png' });
    const chooser = page.waitForEvent('filechooser');
    await input.press('Enter');
    const name = 'Sample-expense-receipt-for-the-robotics-workshop.pdf';
    await (
      await chooser
    ).setFiles({ name, mimeType: 'application/pdf', buffer: Buffer.from('fixture') });
    await expect(dialog.locator('bdi')).toHaveText(name);
    await expect(dialog.getByText('7 B')).toBeVisible();
    await expect(dialog.getByText('Change file')).toBeVisible();
    expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
    await dialog.screenshot({ path: 'test-results/upload-review/selected-' + width + '.png' });
    await dialog.locator('form').evaluate((form: HTMLFormElement) => form.reset());
    await expect(dialog.locator('bdi')).toHaveCount(0);
    await expect(dialog.getByText('Choose file')).toBeVisible();
  });
}
