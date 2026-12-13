import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end smoke test against the production build.
 * `npm run test:e2e` builds first, then this config serves dist/ on port 4319.
 * An existing server on that port is never reused: it could be another project.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4319',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // The test machine may have no GPU. Software WebGL keeps the scenes running.
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'npx vite preview --port 4319 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:4319',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
