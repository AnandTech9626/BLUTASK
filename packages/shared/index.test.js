import { expect, test } from 'vitest';
import { healthResponseSchema } from './index.js';

test('liveness contract prevents accidental payload expansion', () => {
  const valid = { status: 'ok', service: 'blutask-api' };
  expect(healthResponseSchema.safeParse(valid).success).toBe(true);
  expect(healthResponseSchema.safeParse({ ...valid, config: {} }).success).toBe(false);
  expect(healthResponseSchema.safeParse({ ...valid, status: 'unknown' }).success).toBe(false);
});
