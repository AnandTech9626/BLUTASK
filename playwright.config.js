import { defineConfig } from '@playwright/test';

const api = 'http://127.0.0.1:43000';
const web = 'http://127.0.0.1:44173';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  projects: [
    { name: 'api', testMatch: 'health.spec.js', use: { baseURL: api } },
    { name: 'chromium', testMatch: 'web.spec.js', use: { baseURL: web, browserName: 'chromium' } },
  ],
  webServer: [
    { command: 'corepack pnpm --filter @blutask/api exec next start --hostname 127.0.0.1 --port 43000', url: `${api}/api/v1/health`, env: { NEXT_TELEMETRY_DISABLED: '1', BLUTASK_ENV: 'test' } },
    { command: 'corepack pnpm --filter @blutask/web exec vite preview --host 127.0.0.1 --port 44173 --strictPort', url: web, env: { WRANGLER_SEND_METRICS: 'false' } },
  ],
});
