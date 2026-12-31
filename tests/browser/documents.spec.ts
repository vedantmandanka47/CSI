import { test, expect } from './fixtures';
import { id } from './data';
test('event files show a deadline, a scoped download and searchable titles on mobile', async ({
  page,
  api,
}) => {
  api.role = 'committee';
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/documents');
  await expect(page.getByText(/Download before/)).toBeVisible();
  const endpoint = `/api/documents/${id}/download`;
  await page.route('**' + endpoint, (route) =>
    route.fulfill({
      headers: { 'Content-Disposition': 'attachment; filename="robot.jpg"' },
      body: 'synthetic download',
    }),
  );
  const [request, download] = await Promise.all([
    page.waitForRequest('**' + endpoint),
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download robot.jpg' }).click(),
  ]);
  expect(request.method()).toBe('GET');
  expect(download.suggestedFilename()).toBe('robot.jpg');
  expect(await download.failure()).toBeNull();
  await page.locator('#search').fill('different');
  await expect(page.getByText('No matching files shared with you.')).toBeVisible();
  await page.locator('#search').fill('Robotics');
  await expect(page.getByText('Robot workshop')).toBeVisible();
});
