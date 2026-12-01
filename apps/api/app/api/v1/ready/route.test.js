import { describe, expect, it } from 'vitest';
import { GET } from './route.js';

describe('GET /api/v1/ready', () => {
  it('reports degraded database readiness when no database is configured', async () => {
    const response = await GET(new Request('https://api.example/api/v1/ready'));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: 'degraded', checks: { database: 'unavailable' } });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
