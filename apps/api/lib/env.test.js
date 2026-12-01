import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

describe('loadEnv', () => {
  it('fails closed when BLUTASK_ENV is missing', () => {
    expect(() => loadEnv({})).toThrow(/BLUTASK_ENV/);
  });

  it('parses a valid development configuration', () => {
    const config = loadEnv({
      BLUTASK_ENV: 'development',
      NODE_ENV: 'development',
      TRUSTED_WEB_ORIGINS: ' http://localhost:5173 ',
      DATABASE_URL: 'postgresql://user:pass@ep-dev.aws.neon.tech/neondb',
    });
    expect(config.hasDatabase).toBe(true);
    expect(config.trustedWebOrigins).toEqual(['http://localhost:5173']);
    expect(config.isProduction).toBe(false);
  });

  it('rejects development identity in a production process', () => {
    expect(() => loadEnv({ BLUTASK_ENV: 'development', NODE_ENV: 'production' })).toThrow(/development is not allowed in production/);
  });

  it('allows preview identity during production builds', () => {
    expect(loadEnv({ BLUTASK_ENV: 'preview', NODE_ENV: 'production' }).BLUTASK_ENV).toBe('preview');
  });

  it('rejects malformed database URLs without echoing them', () => {
    expect(() => loadEnv({ BLUTASK_ENV: 'development', NODE_ENV: 'development', DATABASE_URL: 'mysql://nope' })).toThrow(/DATABASE_URL/);
  });

  it('enforces the database host allowlist when configured', () => {
    expect(() =>
      loadEnv({
        BLUTASK_ENV: 'development',
        NODE_ENV: 'development',
        DB_HOST_ALLOWLIST: 'ep-prod.aws.neon.tech',
        DATABASE_URL: 'postgresql://user:pass@ep-dev.aws.neon.tech/neondb',
      }),
    ).toThrow(/host is not allowed/);

    const config = loadEnv({
      BLUTASK_ENV: 'production',
      NODE_ENV: 'production',
      DB_HOST_ALLOWLIST: 'ep-prod.aws.neon.tech',
      DATABASE_URL: 'postgresql://user:pass@ep-prod.aws.neon.tech/neondb',
    });
    expect(config.hasDatabase).toBe(true);
  });
});
