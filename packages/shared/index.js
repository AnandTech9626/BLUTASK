import { z } from 'zod';

export const PRODUCT_NAME = 'BLUTASK';
export const healthResponseSchema = z.strictObject({ status: z.literal('ok'), service: z.literal('blutask-api') });
