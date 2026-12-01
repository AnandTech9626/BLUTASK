import { describe, expect, it } from 'vitest';
import { GET } from './route.js';

describe('GET /api/v1/health', () => {
  it('returns the stable liveness contract with security headers', async () => {
    const response = GET(new Request('https://api.example/api/v1/health', { headers: { 'x-request-id': 'req-health' } }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', service: 'blutask-api' });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-request-id')).toBe('req-health');
  });
});
