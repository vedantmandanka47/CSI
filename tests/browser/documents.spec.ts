import { test, expect } from './fixtures';
test('event files show a deadline, a scoped download and searchable titles on mobile', async ({
  page,
  api,
}) => {
  api.role = 'committee';
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/documents');
  await expect(page.getByText(/Download before/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download robot.jpg' })).toHaveAttribute(
    'href',
    /\/api\/documents\/.*\/download/,
  );
  await page.locator('#search').fill('different');
  await expect(page.getByText('No matching files shared with you.')).toBeVisible();
  await page.locator('#search').fill('Robotics');
  await expect(page.getByText('Robot workshop')).toBeVisible();
});
