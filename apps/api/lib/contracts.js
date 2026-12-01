import { z } from 'zod';

export const readinessResponseSchema = z.strictObject({
  status: z.enum(['ok', 'degraded']),
  checks: z.strictObject({ database: z.enum(['ok', 'unavailable']) }),
});
