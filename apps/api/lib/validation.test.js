import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { parseOrThrow } from './validation.js';

describe('parseOrThrow', () => {
  it('returns validated data for valid input', () => {
    const schema = z.object({ title: z.string().min(1).max(160) });
    expect(parseOrThrow(schema, { title: 'Ship Phase 03' })).toEqual({ title: 'Ship Phase 03' });
  });

  it('throws a 422 AppError with stable details', () => {
    const schema = z.object({ dueDate: z.string().date() });
    try {
      parseOrThrow(schema, { dueDate: '2025-13-99' });
      expect.unreachable();
    } catch (error) {
      expect(error.status).toBe(422);
      expect(error.code).toBe('VALIDATION_FAILED');
      expect(error.details[0]).toMatchObject({ path: ['dueDate'] });
    }
  });
});
