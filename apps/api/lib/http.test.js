import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { AppError } from './errors.js';
import { errorResponse, jsonOk, requestIdOf, withErrorHandler } from './http.js';

describe('errorResponse', () => {
  it('serializes a known AppError with request id and no-store headers', async () => {
    const response = errorResponse(new AppError({ status: 422, code: 'VALIDATION_FAILED', message: 'Validation failed.', details: [{ path: ['email'], code: 'INVALID', message: 'Not an email.' }] }), { requestId: 'req-1' });
    expect(response.status).toBe(422);
    expect(response.headers.get('x-request-id')).toBe('req-1');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'Validation failed.', requestId: 'req-1', details: [{ path: ['email'], code: 'INVALID', message: 'Not an email.' }] },
    });
  });

  it('hides internal messages but keeps a request id for 500s', async () => {
    const response = errorResponse(new AppError({ status: 500, code: 'INTERNAL', message: 'secret detail', expose: false }), { requestId: 'req-2' });
    const body = await response.json();
    expect(body.error.message).toBe('Something went wrong.');
    expect(body.error.requestId).toBe('req-2');
  });

  it('maps Zod errors to a 422 validation response', async () => {
    const parsed = z.object({ count: z.number() }).safeParse({ count: 'nope' });
    const response = errorResponse(parsed.error, { requestId: 'req-3' });
    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body.error.code).toBe('VALIDATION_FAILED');
    expect(body.error.details[0].path).toEqual(['count']);
  });
});

describe('jsonOk', () => {
  it('wraps payloads in the data envelope', async () => {
    const response = jsonOk({ status: 'ok' });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { status: 'ok' } });
  });
});

describe('requestIdOf', () => {
  it('accepts a safe client-supplied id and falls back to a generated id', () => {
    expect(requestIdOf(new Request('https://api.example/x', { headers: { 'x-request-id': 'client_123' } }))).toBe('client_123');
    const generated = requestIdOf(new Request('https://api.example/x', { headers: { 'x-request-id': 'bad id!' } }));
    expect(generated).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('withErrorHandler', () => {
  it('attaches the request id to successful responses', async () => {
    const handler = withErrorHandler(() => Response.json({ data: 'ok' }));
    const response = await handler(new Request('https://api.example/x', { headers: { 'x-request-id': 'req-4' } }));
    expect(response.headers.get('x-request-id')).toBe('req-4');
  });

  it('converts thrown AppErrors into safe responses', async () => {
    const handler = withErrorHandler(() => { throw new AppError({ status: 403, code: 'FORBIDDEN', message: 'Denied.' }); });
    const response = await handler(new Request('https://api.example/x'));
    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe('FORBIDDEN');
  });
});
