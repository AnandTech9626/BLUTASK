import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:44174';
export default defineConfig({
  testDir: './tests',
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL, browserName: 'chromium' },
  webServer: {
    command: 'corepack pnpm exec vite preview --host 127.0.0.1 --port 44174 --strictPort',
    url: baseURL,
    env: { WRANGLER_SEND_METRICS: 'false' },
  },
});
