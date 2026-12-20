import { defineConfig } from '@playwright/test';

const port = process.env.TRABALHABR_TEST_PORT || '8021';
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  fullyParallel: true,
  use: { baseURL, browserName: 'chromium', headless: true },
  webServer: { command: 'npm start', url: baseURL, env: { PORT: port }, reuseExistingServer: false },
  projects: [
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
  ],
});
