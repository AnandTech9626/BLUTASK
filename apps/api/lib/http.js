import { randomUUID } from 'node:crypto';
import { AppError } from './errors.js';
import { logger } from './logger.js';

const SECURITY_HEADERS = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

function detailsFromIssues(issues) {
  return issues.map(({ path, code, message }) => ({ path: path.map(String), code, message }));
}

export function errorResponse(error, { requestId = randomUUID() } = {}) {
  if (error instanceof AppError) {
    const body = {
      error: {
        code: error.code,
        message: error.expose ? error.message : 'Something went wrong.',
        requestId,
      },
    };
    if (error.details) body.error.details = error.details;
    if (error.status >= 500) logger.error('request failed', { requestId, code: error.code });
    return Response.json(body, { status: error.status, headers: { ...SECURITY_HEADERS, 'X-Request-Id': requestId } });
  }

  if (error?.name === 'ZodError' && Array.isArray(error.issues)) {
    return errorResponse(new AppError({ status: 422, code: 'VALIDATION_FAILED', message: 'Validation failed.', details: detailsFromIssues(error.issues) }), { requestId });
  }

  logger.error('unhandled error', { requestId, name: error?.name ?? 'UnknownError' });
  return errorResponse(new AppError({ status: 500, code: 'INTERNAL', message: 'Something went wrong.', expose: false }), { requestId });
}

export function jsonOk(data, { status = 200, headers = {} } = {}) {
  return Response.json({ data }, { status, headers: { ...SECURITY_HEADERS, ...headers } });
}

export function requestIdOf(request) {
  const candidate = request?.headers?.get?.('x-request-id');
  return candidate && /^[A-Za-z0-9._-]{1,64}$/.test(candidate) ? candidate : randomUUID();
}

export function withErrorHandler(handler) {
  return async (request, context) => {
    const requestId = requestIdOf(request);
    try {
      const response = await handler(request, context);
      response.headers.set('X-Request-Id', requestId);
      return response;
    } catch (error) {
      return errorResponse(error, { requestId });
    }
  };
}
