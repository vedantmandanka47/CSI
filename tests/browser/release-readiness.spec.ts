import { test, expect } from './fixtures';

test('PDF verification locks during submission and recovers after a service error', async ({ page }) => {
  await page.goto('/verify');
  const file = page.getByLabel('Signed certificate PDF');
  const submit = page.getByRole('button', { name: 'Verify PDF' });
  let unblock!: () => void;
  const pending = new Promise<void>((resolve) => { unblock = resolve; });
  let requests = 0;
  await page.route('**/api/awards/verify', async (route) => {
    if (++requests === 1) {
      await pending;
      return route.fulfill({ status: 503, json: { error: { code: 'FIXTURE', message: 'Unavailable' } } });
    }
    await route.fulfill({ json: { status: 'revoked' } });
  });
  await file.setInputFiles({ name: 'fixture.pdf', mimeType: 'application/pdf', buffer: Buffer.from('fixture') });
  await submit.click();
  try {
    await expect.poll(() => requests).toBe(1);
    await expect(file).toBeDisabled();
    const checking = page.getByRole('button', { name: /Checking/ });
    await expect(checking).toBeDisabled();
    await page.keyboard.press('Enter');
    expect(requests).toBe(1);
  } finally {
    unblock();
  }
  const error = page.getByRole('main').getByRole('alert');
  await expect(error).toBeVisible();
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByText('Revoked', { exact: true })).toBeVisible();
  await expect(error).toHaveCount(0);
  expect(requests).toBe(2);
});

test('private and token pages remain outside the sitemap and opt out of indexing', async ({ page, request }) => {
  const urls = (await (await request.get('/sitemap.xml')).text()).match(/<loc>[^<]+/g) ?? [];
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) {
    expect(new URL(url.slice(5)).pathname).toMatch(/^\/(about|team|privacy|terms|verify|events(\/robotics-lab)?)?$/);
  }
  for (const path of ['/dashboard', '/admin/finance', '/scanner', '/reset-password', '/verify-email']) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  }
});

test('member cannot view presidential handover records or request the archive', async ({ api, page }) => {
  api.role = 'member';
  await page.goto('/admin/handover');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Leadership only');
  await expect(page.getByText('Save transfer choices')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /ZIP/ })).toHaveCount(0);
  expect(api.calls.filter((call) => call.includes('/admin/handover'))).toEqual(['GET /admin/handover']);
});
