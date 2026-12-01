import { healthResponseSchema } from '@blutask/shared';
import { requestIdOf } from '../../../../lib/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Liveness: deliberately independent of the database. Readiness lives at /api/v1/ready.
export function GET(request) {
  const body = healthResponseSchema.parse({ status: 'ok', service: 'blutask-api' });
  return Response.json(body, {
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Request-Id': requestIdOf(request) },
  });
}
