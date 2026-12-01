import { readinessResponseSchema } from '../../../../lib/contracts.js';
import { requestIdOf } from '../../../../lib/http.js';
import { logger } from '../../../../lib/logger.js';
import { prisma } from '../../../../lib/prisma.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const requestId = requestIdOf(request);
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Request-Id': requestId };
  if (!prisma) {
    return Response.json(readinessResponseSchema.parse({ status: 'degraded', checks: { database: 'unavailable' } }), { status: 503, headers });
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json(readinessResponseSchema.parse({ status: 'ok', checks: { database: 'ok' } }), { headers });
  } catch {
    logger.warn('readiness database check failed');
    return Response.json(readinessResponseSchema.parse({ status: 'degraded', checks: { database: 'unavailable' } }), { status: 503, headers });
  }
}
