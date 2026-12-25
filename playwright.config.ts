import { defineConfig, devices } from '@playwright/test';

const precommitPort = process.env.PLAYWRIGHT_PRECOMMIT_PORT;
const baseURL = `http://127.0.0.1:${precommitPort ?? '4321'}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
    },
  },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${precommitPort ?? '4321'}`,
    url: baseURL + (process.env.BASE_PATH ?? '').replace(/\/+$/, '') + '/',
    reuseExistingServer: !process.env.CI && !precommitPort,
    timeout: 30_000,
  },
});
