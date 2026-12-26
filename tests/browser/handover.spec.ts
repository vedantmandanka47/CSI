import { test, expect } from './fixtures';
import { id } from './data';
test('VP can select unfinished work on mobile while archive access stays presidential', async ({
  page,
  api,
}) => {
  api.role = 'vp';
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/admin/handover');
  await page.getByLabel('Carry forward Workshop').check();
  await expect(page.getByText('Download Workshop ZIP')).toHaveCount(0);
  const post = page.waitForRequest(
    (r) => r.url().endsWith('/admin/handover') && r.method() === 'POST',
  );
  await page.getByText('Save transfer choices').click();
  expect((await post).postDataJSON()).toEqual({ events: [id], digest: 'a'.repeat(64) });
  await expect(page.getByText('Transfer choices saved.')).toBeVisible();
  api.role = 'president';
  await page.reload();
  await expect(page.getByText('Download Workshop ZIP')).toHaveAttribute(
    'href',
    '/api/admin/handover/archive/' + id,
  );
});
