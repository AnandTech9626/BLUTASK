// Development-only seed. Never run in preview or production.
// Requires an explicit opt-in in addition to a development environment identity.
// Phase 03 seeds only the development organization; member/team/project fixtures
// are intentionally deferred until later phases provide their flows.
import { env } from '../lib/env.js';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';

const isDevelopment = env.BLUTASK_ENV === 'development' && env.NODE_ENV === 'development';
const optedIn = process.env.SEED_DEV_DATABASE === 'true';
if (!isDevelopment || !optedIn) {
  logger.error('seed refused: requires development environment and SEED_DEV_DATABASE=true');
  process.exit(1);
}
if (!prisma) {
  logger.info('seed skipped: DATABASE_URL is not configured');
  process.exit(0);
}

const organization = await prisma.organization.upsert({
  where: { slug: 'dev' },
  update: {},
  create: { slug: 'dev', name: 'BLUTASK Development', timezone: 'UTC', status: 'ACTIVE' },
});
logger.info('development organization ready', { orgId: organization.id });
await prisma.$disconnect();
