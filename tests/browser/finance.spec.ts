import { test, expect } from './fixtures';

test('treasurer prepares an event expense with a required receipt on mobile', async ({
  page,
  api,
}) => {
  api.role = 'treasurer';
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/admin/finance');
  await expect(page.getByText('Available balance')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review overrun' })).toHaveCount(0);
  await page.getByRole('button', { name: 'New expense' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Event', { exact: true }).selectOption({ index: 1 });
  await form.getByLabel('Description or reference').fill('Supplies');
  await form.getByLabel('Amount in INR').fill('50.25');
  await expect(form.locator('input[type=file]')).toHaveAttribute('required', '');
  await form
    .locator('input[type=file]')
    .setInputFiles({
      name: 'bill.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4'),
    });
  await form.getByRole('button', { name: 'Submit for approval' }).click();
  await expect(page.getByText(/Recorded/)).toBeVisible();
  await expect(page.getByText('New expense')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
test('VP must justify overrun and cannot close the period', async ({ page, api }) => {
  api.role = 'vp';
  await page.goto('/admin/finance');
  await page.getByRole('button', { name: 'Review overrun' }).click();
  await expect(page.getByLabel('Reason')).toHaveAttribute('required', '');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Statements' }).click();
  await expect(page.getByRole('link', { name: 'Excel' })).toHaveAttribute(
    'href',
    '/api/finance/report/xlsx',
  );
  await expect(page.getByRole('button', { name: 'Close financial period' })).toHaveCount(0);
});
test('mentor receives summary only', async ({ page, api }) => {
  api.role = 'mentor';
  await page.goto('/admin/finance');
  await expect(page.getByText('Available balance')).toBeVisible();
  await expect(page.getByText('Ledger', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Download receipt')).toHaveCount(0);
});
