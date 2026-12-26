import { defineConfig } from '@playwright/test';
if (!process.env.REHEARSAL_DIR || !process.env.REHEARSAL_PASSWORD)
  throw new Error('Use npm run test:browser:live to create isolated staging.');
export default defineConfig({
  testDir: './tests/e2e/browser',
  workers: 1,
  reporter: 'list',
  timeout: 45000,
  expect: { timeout: 8000 },
  outputDir: 'test-results/live',
  use: {
    baseURL: 'http://127.0.0.1:34781',
    browserName: 'chromium',
    timezoneId: 'Asia/Kolkata',
    reducedMotion: 'reduce',
    actionTimeout: 8000,
  },
});
