import { expect, test } from '@playwright/test';

test('production Next server serves safe, uncached liveness JSON', async ({ request }) => {
  const response = await request.get('/api/v1/health', { headers: { Origin: 'https://untrusted.example' } });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok', service: 'blutask-api' });
  expect(response.headers()['cache-control']).toBe('no-store');
  expect(response.headers()['access-control-allow-origin']).toBeUndefined();
  expect((await request.post('/api/v1/health')).status()).toBe(405);
});
