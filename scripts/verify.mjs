import { spawnSync } from 'node:child_process';

for (const task of ['lint', 'test', 'build']) {
  const result = spawnSync('corepack', ['pnpm', task], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', WRANGLER_SEND_METRICS: 'false', BLUTASK_ENV: 'test' },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
