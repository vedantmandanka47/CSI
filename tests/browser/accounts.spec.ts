import { test, expect, email, password, code } from './fixtures';

test('guest home, signup validation and email verification', async ({ page, api }) => {
  await page.goto('/');
  const main = page.getByRole('main');
  await expect(main.getByText('Membership enrollment open')).toBeVisible();
  await expect(main.getByText('Robotics lab')).toBeVisible();
  await main.locator('summary').first().click();
  await expect(main.locator('details').first()).toHaveAttribute('open', '');
  await main.getByRole('link', { name: 'Create an account' }).first().click();
  await page.locator('#fullName').fill('Test Student');
  await page.locator('#email').fill(email);
  const submit = page.getByRole('button', { name: 'Create account' });
  await expect(submit).toBeDisabled();
  await page.locator('#password').fill(password);
  await page.locator('#confirmPassword').fill('wrong');
  await submit.click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Passwords do not match');
  expect(api.calls).not.toContain('POST /auth/signup');
  await page.locator('#confirmPassword').fill(password);
  await page.locator('#email').fill('bad');
  await submit.click();
  await expect(page.locator('#email')).toHaveAccessibleDescription('Enter a valid email address');
  await page.locator('#email').fill(email);
  await submit.click();
  await expect(page.getByText('Check your inbox')).toBeVisible();
  expect(api.calls).toContain('POST /auth/signup');
  await page.goto('/verify-email#token=fixture-verification');
  await expect(page.getByText('Email verified', { exact: true })).toBeVisible();
  expect(api.calls.filter((c) => c === 'POST /auth/verify-email')).toHaveLength(1);
});

test('sign in returns to event, session persists and sign out removes member access', async ({
  page,
}) => {
  await page.goto('/login?redirect=/events/robotics-lab');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/events\/robotics-lab$/);
  await expect(page.getByRole('button', { name: 'Register as Member' })).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: 'Open dashboard' }).first().click();
  await expect(page.getByRole('heading', { name: 'Test Student' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to see your records' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sign in to see your records' })).toBeVisible();
});

test('request and redeem a password reset link', async ({ page, api }) => {
  await page.goto('/forgot-password');
  await page.locator('#email').fill(email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByText('Check your inbox', { exact: true })).toBeVisible();
  expect(api.calls).toContain('POST /auth/forgot-password');
  await page.goto('/reset-password#token=fixture-reset');
  await page.locator('#newPassword').fill(password);
  await page.locator('#confirmPassword').fill(password);
  await page.getByRole('button', { name: 'Update password' }).click();
  await expect(page.getByText('Password updated', { exact: true })).toBeVisible();
  expect(api.calls).toContain('POST /auth/reset-password');
});

test('public verification rejects malformed codes and shows both credential types', async ({
  page,
}) => {
  await page.goto('/verify');
  const input = page.getByLabel('Verification code');
  await input.fill('bad');
  await input.press('Enter');
  await expect(input).toHaveAccessibleDescription(/Enter 16/);
  await input.fill(code);
  await input.press('Enter');
  await expect(page.getByText('Certificate verified')).toBeVisible();
  await page.goto('/verify/passport/' + code);
  await expect(page.getByText('Activity passport verified')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(email);
});

test('applicants can manage recovery and sessions without member records', async ({
  page,
  api,
}) => {
  api.role = 'applicant';
  await page.goto('/dashboard');
  await expect(page.getByText('Applicant',{exact:true})).toBeVisible();
  expect(api.calls).not.toContain('GET /me/dashboard');
  await expect(page.getByText('Show member ID')).toHaveCount(0);
  await expect(page.locator('a[href="/id-card"], a[href="/passport"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Account security' }).click();
  await page.getByLabel('Backup email').fill('backup@example.org');
  await page.getByLabel('Current password').fill(password);
  await page.getByRole('button', { name: 'Send verification code' }).click();
  await page.getByLabel('Six-digit verification code').fill('123456');
  await page.getByRole('button', { name: 'Verify address' }).click();
  await expect(page.getByText('Verified · backup@example.org')).toBeVisible();
  await page.getByRole('button', { name: 'End session' }).click();
  await expect(page.getByText('Old browser')).toHaveCount(0);
  await expect(page.getByText('Current browser')).toBeVisible();
});

test('first officer sign-in requires email setup and an authenticator code', async ({ page }) => {
  await page.route('**/api/auth/login', async (route) => {
    const body = route.request().postDataJSON();
    if (body.otp === '123456') return route.fallback();
    return route.fulfill({
      status: 401,
      json: { error: { code: 'MFA_SETUP', message: 'Setup required' } },
    });
  });
  await page.route('**/api/auth/mfa/setup', (route) =>
    route.fulfill({ json: { secret: 'TESTSETUPKEY' } }),
  );
  await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Email setup code').fill('test-code');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('TESTSETUPKEY')).toBeVisible();
  await page.getByLabel('Authenticator code').fill('123456');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test('an applicant submits the selected cash plan and sees payment instructions', async ({
  page,
  api,
}) => {
  api.role = 'applicant';
  let submitted = false;
  await page.route('**/api/membership/apply', (route) => {
    const data = route.request().postDataJSON();
    submitted = data.method === 'cash' && data.years === 2 && data.paise === 15000;
    return route.fulfill({ json: {} });
  });
  await page.route('**/api/membership/mine', (route) =>
    submitted
      ? route.fulfill({
          json: {
            items: [
              {
                id: 'application',
                years: 2,
                paise: 15000,
                method: 'cash',
                createdAt: '2026-01-01',
                status: 'awaiting_payment',
              },
            ],
            plans: [],
            accepting: true,
          },
        })
      : route.fallback(),
  );
  await page.goto('/dashboard');
  await page.getByLabel('Payment method').selectOption('cash');
  await page.getByRole('button', { name: 'Submit application' }).click();
  await expect(page.getByText(/to the Treasurer in cash/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit application' })).toHaveCount(0);
});

test('leadership approval releases funds and exposes a downloadable receipt', async ({
  page,
  api,
}) => {
  api.role = 'president';
  let approved = false;
  await page.route('**/api/membership/ledger', (route) =>
    route.fulfill({
      json: {
        items: [
          {
            id: 'paid-test',
            years: 1,
            paise: 12000,
            method: 'cash',
            createdAt: '2026-01-01',
            receivedAt: '2026-01-02',
            reference: 'CASH001',
            status: approved ? 'approved' : 'paid',
            user: { name: 'Test Student', enrollmentNo: '123456' },
          },
        ],
        available: approved ? 12000 : 0,
        reserved: approved ? 0 : 12000,
        refunded: 0,
        accepting: true,
        drive: null,
      },
    }),
  );
  await page.route('**/api/membership/paid-test/action', (route) => {
    const data = route.request().postDataJSON();
    approved = data.kind === 'approve' && data.expiry === '2035-06-01';
    return route.fulfill({ json: {} });
  });
  await page.goto('/admin/payments');
  await expect(page.getByText('Confirm payment')).toHaveCount(0);
  await page.locator('summary').filter({ hasText: 'Approve membership' }).click();
  await page.getByLabel(/Valid through/).fill('2035-06-01');
  await page.getByRole('button', { name: 'Approve membership' }).click();
  await expect(page.getByText(/approved ·/i)).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download receipt' }).click();
  expect((await download).suggestedFilename()).toBe('CSI-paid-test.txt');
});

test('login hydrates before a fast drive response changes signup links', async ({ page }) => {
  let delayed = false;
  await page.route(/\/chunks\/app\/.*login\/page-[^/]+\.js$/, async (route) => {
    delayed = true;
    const response = await route.fetch();
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.fulfill({ response });
  });
  await page.goto('/login?redirect=/events/robotics-lab');
  expect(delayed).toBe(true);
  await expect(page.getByRole('link', { name: 'Create an account' })).toBeVisible();
});
