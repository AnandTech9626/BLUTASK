import { z } from 'zod';

const postgresUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => /^postgres(ql)?:\/\//i.test(value), 'Must be a PostgreSQL connection URL');

function safeHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Required: a missing environment identity fails closed.
  BLUTASK_ENV: z.enum(['development', 'test', 'preview', 'production']),
  TRUSTED_WEB_ORIGINS: z.string().trim().optional().default(''),
  DB_HOST_ALLOWLIST: z.string().trim().optional().default(''),
  DATABASE_URL: postgresUrl.optional(),
  DIRECT_URL: postgresUrl.optional(),
});

export function loadEnv(source = process.env) {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Invalid environment configuration (${names}).`);
  }
  const config = parsed.data;

  // Fail closed: a production process must never run with development identity.
  if (config.NODE_ENV === 'production' && config.BLUTASK_ENV === 'development') {
    throw new Error('Invalid environment configuration: development is not allowed in production.');
  }

  const allowlist = config.DB_HOST_ALLOWLIST.split(',').map((host) => host.trim()).filter(Boolean);
  for (const [name, value] of [
    ['DATABASE_URL', config.DATABASE_URL],
    ['DIRECT_URL', config.DIRECT_URL],
  ]) {
    if (value && allowlist.length > 0 && !allowlist.includes(safeHost(value))) {
      throw new Error(`Invalid environment configuration (${name} host is not allowed).`);
    }
  }

  return {
    ...config,
    trustedWebOrigins: config.TRUSTED_WEB_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
    dbHostAllowlist: allowlist,
    hasDatabase: Boolean(config.DATABASE_URL),
    isProduction: config.NODE_ENV === 'production',
    isTest: config.NODE_ENV === 'test',
  };
}

export const env = loadEnv();
