import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:34781';
const api = 'http://127.0.0.1:34782';

export default defineConfig({
  testDir: './tests/browser',
  outputDir: 'test-results/browser',
  snapshotPathTemplate: '{testDir}/references/{arg}{ext}',
  updateSnapshots: 'none',
  forbidOnly: !!process.env.CI,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node --import tsx tests/browser/server.ts',
      url: api + '/api/public/status',
      reuseExistingServer: false,
    },
    {
      command: 'node node_modules/next/dist/bin/next start apps/web -p 34781 -H 127.0.0.1',
      url: baseURL + '/about',
      env: { API_INTERNAL_URL: api, PUBLIC_APP_URL: baseURL },
      reuseExistingServer: false,
    },
  ],
});
