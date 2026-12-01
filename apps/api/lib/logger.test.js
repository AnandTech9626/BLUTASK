import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from './logger.js';

afterEach(() => vi.restoreAllMocks());

describe('logger', () => {
  it('redacts secret-like keys before writing', () => {
    const write = vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.error('login attempt', { authorization: 'Bearer secret', DATABASE_URL: 'postgresql://user:pass@host/db', count: 1 });
    expect(write).toHaveBeenCalledOnce();
    const payload = JSON.parse(write.mock.calls[0][0]);
    expect(payload.message).toBe('login attempt');
    expect(payload.data.authorization).toBe('[REDACTED]');
    expect(payload.data.DATABASE_URL).toBe('[REDACTED]');
    expect(payload.data.count).toBe(1);
  });
});
