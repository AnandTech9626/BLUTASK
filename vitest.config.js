import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'contracts', include: ['packages/**/*.test.js', 'apps/api/**/*.test.js'], env: { BLUTASK_ENV: 'test' } } },
      'apps/web/vitest.config.js',
    ],
  },
});
