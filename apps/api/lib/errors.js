export class AppError extends Error {
  constructor({ status = 500, code = 'INTERNAL', message = 'Something went wrong.', details, expose = true, cause } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.expose = expose;
    if (details !== undefined) this.details = details;
    if (cause !== undefined) this.cause = cause;
  }
}

export const errors = {
  badRequest: (message = 'Invalid request.', code = 'BAD_REQUEST') => new AppError({ status: 400, code, message }),
  unauthorized: (message = 'Authentication required.') => new AppError({ status: 401, code: 'UNAUTHORIZED', message }),
  forbidden: (message = 'You do not have permission.') => new AppError({ status: 403, code: 'FORBIDDEN', message }),
  notFound: (message = 'Resource not found.') => new AppError({ status: 404, code: 'NOT_FOUND', message }),
  conflict: (message = 'Conflict.', code = 'CONFLICT') => new AppError({ status: 409, code, message }),
  validation: (message = 'Validation failed.', details) => new AppError({ status: 422, code: 'VALIDATION_FAILED', message, details }),
  unavailable: (message = 'Service temporarily unavailable.', code = 'UNAVAILABLE') => new AppError({ status: 503, code, message }),
};
