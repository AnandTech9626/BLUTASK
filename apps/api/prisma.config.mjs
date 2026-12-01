// Prisma 7 configuration (JavaScript-only project).
// Prisma 7 no longer reads connection URLs from schema.prisma and does not
// auto-load .env files, so this file loads local env files when present and
// points Migrate at the direct URL. The Next.js runtime uses the pooled
// DATABASE_URL via the Neon driver adapter, not this CLI config.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

const cwd = process.cwd();
for (const envFile of ['.env', '.env.local']) {
  const candidate = path.join(cwd, envFile);
  if (existsSync(candidate)) process.loadEnvFile(candidate);
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.mjs',
  },
  // Migrations use the direct (non-pooled) connection when available.
  datasource: process.env.DIRECT_URL ? { url: process.env.DIRECT_URL } : undefined,
});
