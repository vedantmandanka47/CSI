import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateTotp } from '../../../apps/api/src/common/crypto/totp';
const password = process.env.REHEARSAL_PASSWORD!;
const inbox = (name: string) => readFileSync(join(process.env.REHEARSAL_DIR!, name), 'utf8');
async function visit(page: Page, path: string) {
  const session = page.waitForResponse((r) => r.url().endsWith('/api/auth/me'));
  const response = await page.goto(path);
  await session;
  await expect(page.locator('main')).toHaveCount(1);
  return response;
}
async function signIn(page: Page, role: string) {
  await visit(page, '/login');
  await page.locator('#email').fill(role + '@example.invalid');
  await page.locator('#password').fill(password);
  const submit = page.getByRole('button', { name: /^Sign in$/i });
  if (role === 'president') {
    const failed = page.waitForResponse((r) => r.url().endsWith('/api/auth/login'));
    await submit.click();
    expect((await failed).status()).toBe(503);
    expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  }
  await submit.click();
  if (role === 'president') {
    await expect(page.locator('#setup')).toBeVisible();
    await page.locator('#setup').fill(inbox('code'));
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    const secret = await page.locator('form code').innerText();
    await page.locator('#otp').fill(generateTotp(secret));
    await submit.click();
  }
  await expect(page).toHaveURL(/\/dashboard/);
}
test.beforeEach(({ page }) => {
  page.on('pageerror', (err) => {
    throw err;
  });
});
test('phone navigation, page structure, response times and install assets', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 360, height: 760 });
  for (const path of ['/', '/events', '/verify', '/login', '/register']) {
    const response = await visit(page, path);
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
    const ms = await page.evaluate(() =>
      Math.round(
        performance.getEntriesByType('navigation')[0]?.duration ?? Number.POSITIVE_INFINITY,
      ),
    );
    console.log(path, ms, 'ms');
    expect(ms).toBeLessThan(8000);
  }
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons).toHaveLength(2);
  for (const icon of manifest.icons)
    expect((await request.get(icon.src)).headers()['content-type']).toContain('image/png');
});
test('open drive signup and email verification', async ({ page }) => {
  await visit(page, '/register');
  await page.locator('#fullName').fill('Student Example');
  await page.locator('#email').fill('student@example.invalid');
  await page.locator('#enrollmentNo').fill('GCET1003');
  await page.locator('#password').fill(password);
  await page.locator('#confirmPassword').fill(password);
  await page.getByRole('button', { name: /create account/i }).click();
  await expect(page.getByText('student@example.invalid', { exact: true })).toBeVisible();
  await page.goto('/verify-email#token=' + inbox('verify'));
  await expect(page.getByText('Email verified', { exact: true })).toBeVisible();
});
test('member can view personal records and cannot review the handover', async ({ page }) => {
  await signIn(page, 'member');
  await visit(page, '/id-card');
  await expect(page.getByText('Active member', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Test member', exact: true })).toBeVisible();
  await visit(page, '/passport');
  await expect(page.getByRole('heading', { name: 'Activity passport', exact: true })).toBeVisible();
  expect((await page.request.get('/api/admin/handover')).status()).toBe(403);
});
test('President sets up MFA and accesses administration', async ({ page }) => {
  await signIn(page, 'president');
  for (const [path, name] of [
    ['members', 'Membership applications'],
    ['terms', 'Academic terms'],
    ['attendance', 'Attendance sessions'],
  ]) {
    await page.goto('/admin/' + path);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  expect((await page.request.get('/api/admin/terms')).ok()).toBeTruthy();
});

test('the calendar and anonymous event download use the live API', async ({ request }) => {
  const page = await request.get('/events/robotics-lab');
  expect(page.status()).toBe(200);
  expect(await page.text()).toContain('Build and test a small robot.');
  const item = await (await request.get('/api/events/robotics-lab')).json();
  for (const path of ['/api/calendar/feed.ics', '/api/events/' + item.data.id + '/ics']) {
    const download = await request.get(path);
    expect(download.status()).toBe(200);
    expect(await download.text()).toContain('BEGIN:VCALENDAR');
  }
});
