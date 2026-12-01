import { describe, expect, it } from 'vitest';
import { AppError, errors } from './errors.js';

describe('AppError', () => {
  it('carries status, code and optional details', () => {
    const error = new AppError({ status: 409, code: 'CONFLICT', message: 'Conflict.', details: [{ path: ['id'], code: 'TAKEN' }] });
    expect(error).toBeInstanceOf(Error);
    expect(error.status).toBe(409);
    expect(error.code).toBe('CONFLICT');
    expect(error.expose).toBe(true);
    expect(error.details).toHaveLength(1);
  });

  it('catalog returns typed, stable errors', () => {
    expect(errors.notFound().status).toBe(404);
    expect(errors.forbidden().status).toBe(403);
    expect(errors.unauthorized().status).toBe(401);
    expect(errors.conflict().status).toBe(409);
    expect(errors.validation().code).toBe('VALIDATION_FAILED');
    expect(errors.unavailable().status).toBe(503);
  });
});
