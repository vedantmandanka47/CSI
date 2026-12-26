import { test, expect } from './fixtures';
test('public PDF detector displays replacement status without a login', async ({ page }) => {
  await page.goto('/verify');
  await page
    .getByLabel('Signed certificate PDF')
    .setInputFiles({ name: 'test.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test') });
  await page.getByRole('button', { name: 'Verify PDF' }).click();
  await expect(page.getByText('Replaced — no longer valid')).toBeVisible();
});
test('VP reviews a late task with locked event controls on mobile', async ({ api, page }) => {
  api.role = 'vp';
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/admin/certificates');
  await expect(page.getByText(/Late check-in/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Upload PDF' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Disable certificates' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Approve and sign' }).click();
  await expect(page.getByRole('dialog').getByRole('checkbox')).toBeVisible();
});
test('members can find their signed PDF on the dashboard', async ({ api, page }) => {
  api.role = 'member';
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Design lab · Download PDF' })).toHaveAttribute(
    'href',
    /\/api\/awards\/mine\//,
  );
});
