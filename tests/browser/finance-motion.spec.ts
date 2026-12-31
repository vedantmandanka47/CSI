import { test, expect } from './fixtures';

for (const width of [390, 1440]) {
  test.describe('Finance feedback at ' + width, () => {
    test.use({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: 'no-preference',
    });
    test('section, filter and dialog respond to input method', async ({ page, api }) => {
      api.role = 'treasurer';
      await page.addInitScript(() => {
        sessionStorage.setItem('csi:intro', '1');
        document.addEventListener('transitionrun', (event) => {
          const target = event.target as HTMLElement;
          if (event.propertyName !== 'opacity') return;
          const data = document.documentElement.dataset;
          if (target.matches('dialog.finance-dialog')) {
            if (target.classList.contains('exiting'))
              data.exit = getComputedStyle(target).transitionDuration;
            else data.enter = getComputedStyle(target).transitionDuration;
          }
        });
      });
      await page.goto('/admin/finance');
      const ledger = page.getByRole('button', { name: 'Ledger', exact: true });
      const trigger = page.getByRole('button', { name: 'New other income' });
      const filter = page.locator('#filter-event');
      const root = page.locator('html');
      await ledger.click();
      await expect(ledger).toHaveAttribute('aria-pressed', 'true');
      await filter.click();
      if (await page.evaluate(() => CSS.supports('appearance: base-select'))) {
        await expect(filter.locator('option').first()).toBeVisible();
      }
      await page.keyboard.press('Escape');
      await trigger.click();
      await expect(root).toHaveAttribute('data-enter', '0.25s');
      await page
        .getByRole('dialog')
        .evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished)));
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(root).toHaveAttribute('data-exit', '0.18s');
      await expect(trigger).toBeFocused();
      await trigger.press('Enter');
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate((d) => d.getAnimations().length)).toBe(0);
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.getByRole('button', { name: 'Review', exact: true }).click();
      await trigger.click();
      expect(await dialog.evaluate((d) => d.getAnimations().length)).toBe(0);
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    });
    test('retry is locked until a response and reports the result in place', async ({
      page,
      api,
    }) => {
      api.role = 'treasurer';
      let count = 0;
      let finish!: () => void;
      const response = new Promise<void>((resolve) => {
        finish = resolve;
      });
      await page.route('**/api/finance', async (route) => {
        if (route.request().method() !== 'POST') return route.fallback();
        if (++count === 1)
          return route.fulfill({
            status: 400,
            json: { error: { code: 'VALIDATION_ERROR', message: 'Enter a positive amount.' } },
          });
        await response;
        await route.fulfill({ json: { state: 'submitted' } });
      });
      await page.goto('/admin/finance');
      const trigger = page.getByRole('button', { name: 'New other income' });
      await trigger.click();
      const form = page.getByRole('dialog');
      await form.getByLabel('Description or reference').fill('Sample entry');
      const amount = form.getByLabel('Amount in INR');
      await amount.fill('0');
      const submit = form.locator('button[type=submit]');
      const size = () => submit.evaluate((el: HTMLButtonElement) => el.offsetWidth);
      const widthBefore = await size();
      await submit.click();
      await expect(form.getByRole('alert')).toHaveText('Enter a positive amount.');
      await amount.fill('120');
      await submit.dblclick();
      await expect(submit).toBeDisabled();
      await expect(submit).toContainText('Saving');
      await expect(form.getByText('Saved')).toHaveCount(0);
      expect(await size()).toBe(widthBefore);
      finish();
      await expect(submit).toContainText('Saved');
      expect(await size()).toBe(widthBefore);
      await expect(page.getByText(/Recorded · submitted/)).toBeVisible();
      await expect(trigger).toBeFocused();
      expect(count).toBe(2);
    });
  });
}
