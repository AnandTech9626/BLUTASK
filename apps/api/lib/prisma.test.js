import { PrismaClient } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { createPrismaClient, prisma } from './prisma.js';

describe('Prisma client foundation', () => {
  it('exposes the generated JavaScript client type', () => {
    expect(typeof PrismaClient).toBe('function');
  });

  it('returns null when no connection string is configured', () => {
    expect(createPrismaClient({ connectionString: undefined })).toBeNull();
  });

  it('constructs a client for a provided Neon connection string without connecting', () => {
    const client = createPrismaClient({ connectionString: 'postgresql://user:pass@ep-test.aws.neon.tech/neondb' });
    expect(client).toBeTruthy();
    expect(typeof client.$queryRaw).toBe('function');
    expect(typeof client.$disconnect).toBe('function');
  });

  it('defaults to an unconfigured client in the current test process', () => {
    // No DATABASE_URL is set for these unit tests, so the singleton must stay null.
    expect(prisma).toBeNull();
  });
});
