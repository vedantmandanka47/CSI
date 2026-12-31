import { defineConfig } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  testDir: './tests/visual',
  fullyParallel: true,
  workers: 2,
  use: { ...base.use, trace: 'off' },
  outputDir: 'test-results/layout-run',
});
