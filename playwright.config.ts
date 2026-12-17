import { defineConfig } from '@playwright/test';

// Runs against the built site served with the real _headers (CSP included). Run `npm run build` first.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:4330',
    // Uses the locally installed Google Chrome; run `npx playwright install chromium` and drop this line to use Playwright's own.
    channel: 'chrome',
    timezoneId: 'America/New_York', // far from KK on purpose
  },
  webServer: { command: 'node scripts/serve.mjs 4330', url: 'http://localhost:4330', reuseExistingServer: true },
});
