import { test, expect, email } from './fixtures';

test('calendar recovers, filters and allows a guest to register with consent', async ({
  page,
  api,
}) => {
  api.outage = true;
  await page.goto('/events');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Calendar unavailable');
  api.outage = false;
  await page.getByRole('button', { name: 'Retry' }).click();
  const event = page.getByRole('link', { name: /Register.*Robotics lab/ });
  await expect(event).toBeVisible();
  await page.getByRole('button', { name: 'Hackathons' }).click();
  await expect(page.getByText('No events found')).toBeVisible();
  await page.getByRole('button', { name: 'Workshops' }).click();
  await expect(event).toBeVisible();
  await page.getByRole('searchbox').fill('absent');
  await expect(page.getByText('No events found')).toBeVisible();
  await page.getByRole('button', { name: 'Clear all filters' }).click();
  await event.click();
  const submit = page.getByRole('button', { name: 'Register as Guest' });
  await expect(submit).toBeDisabled();
  await page.locator('#guest-name').fill('Test Guest');
  await page.locator('#guest-email').fill(email);
  await page.locator('#guest-college').fill('GCET');
  await page.locator('#guest-phone').fill('9876543210');
  await page.locator('#guest-consent').check();
  await submit.click();
  await expect(page.getByText('Guest registration saved')).toBeVisible();
  await expect(submit).toHaveCount(0);
});

for (const full of [false, true]) {
  test(
    full ? 'member joins and leaves waitlist' : 'member registers and cancels',
    async ({ page, api }) => {
      api.role = 'member';
      api.full = full;
      await page.goto('/events/robotics-lab');
      const join = page.getByRole('button', {
        name: full ? 'Join Member Waitlist' : 'Register as Member',
      });
      await join.click();
      const cancel = page.getByRole('button', {
        name: full ? 'Cancel Waitlist Position' : 'Cancel Registration',
      });
      await expect(cancel).toBeVisible();
      expect(api.registration).toBe(full ? 'waitlisted' : 'registered');
      page.once('dialog', (dialog) => dialog.accept());
      await cancel.click();
      await expect(join).toBeVisible();
      expect(api.registration).toBeNull();
      expect(api.calls.filter((c) => c === 'GET /events/robotics-lab')).toHaveLength(3);
    },
  );
}

test('external events show organizer link without local signup or invented seat counts', async ({
  page,
  api,
}) => {
  api.external = true;
  await page.goto('/events/robotics-lab');
  await expect(page.getByRole('link', { name: /Register with organizer/ })).toHaveAttribute(
    'href',
    'https://example.org/sign-up',
  );
  await expect(page.getByText('GCET students')).toBeVisible();
  await expect(page.getByText(/seats filled/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Register as Guest' })).toHaveCount(0);
});
test('college approval stays private until registration is configured and leadership publishes', async ({
  page,
  api,
}) => {
  api.role = 'president';
  await page.goto('/admin/event-planning');
  await expect(page.getByText(/College confirmed/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publish event' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Registration settings' }).click();
  await expect(page.getByLabel('External registration URL')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Use as template' }).click();
  await expect(page.getByLabel('Workflow')).toHaveValue('Prepare letter');
  await expect(page.getByLabel('Occurrences')).toHaveValue('2');
});
test('faculty can propose without booking or registration controls', async ({ page, api }) => {
  api.role = 'faculty';
  await page.goto('/admin/event-planning');
  await expect(page.getByRole('button', { name: 'New proposal' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Registration settings' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Postpone date' })).toHaveCount(0);
});

test('guest pass email and private QR work on mobile without registration', async ({
  page,
  api,
}) => {
  api.external = true;
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/events/robotics-lab');
  await page.getByText('Get a guest attendance pass').click();
  for (const [name, value] of Object.entries({
    name: 'Guest Person',
    email: 'guest@example.org',
    college: 'GCET',
    phone: '9876543210',
  }))
    await page.locator('#pass-' + name).fill(value);
  await page.getByLabel(/I agree to CSI/).check();
  await page.getByRole('button', { name: 'Email my pass' }).click();
  await expect(page.getByText(/Check your inbox/)).toBeVisible();
  expect(api.registration).toBeNull();
  await page.goto('/events/robotics-lab#guest-pass=csi_guest.' + 'a'.repeat(64));
  await page.reload();
  await expect(page.getByAltText('Guest attendance QR')).toBeVisible();
});
test('President can preview a list, inspect a mismatch and choose export columns', async ({
  page,
  api,
}) => {
  api.role = 'president';
  await page.goto('/admin/attendance');
  await page.getByText('Import registration list').click();
  await page.getByLabel('Preview file').setInputFiles({
    name: 'list.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('email\nguest@example.org'),
  });
  await expect(page.getByText('guest@example.org')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Replace registration list' })).toBeVisible();
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  await expect(page.getByLabel('Reason for decision')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Configure export fields' }).click();
  await expect(page.getByRole('dialog').getByLabel('email')).not.toBeChecked();
});
