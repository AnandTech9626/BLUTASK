import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';
import { neonConfig } from '@neondatabase/serverless';
import WebSocket from 'ws';
import { env } from './env.js';

// Neon's serverless driver needs a WebSocket implementation in the Node runtime.
neonConfig.webSocketConstructor = WebSocket;

const globalForPrisma = globalThis;

export function createPrismaClient({ connectionString = env.DATABASE_URL } = {}) {
  if (!connectionString) return null;
  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({ adapter });
}

// Reuse the client across dev hot reloads. A null value (database not configured)
// is intentional and resolved on the next process start after configuration.
export const prisma = globalForPrisma.__blutaskPrisma ?? createPrismaClient();
if (globalForPrisma.__blutaskPrisma === undefined) globalForPrisma.__blutaskPrisma = prisma;
