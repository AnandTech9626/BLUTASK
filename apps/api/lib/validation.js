import { AppError } from './errors.js';

export function parseOrThrow(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map(({ path, code, message }) => ({
      path: path.map(String),
      code,
      message,
    }));
    throw new AppError({ status: 422, code: 'VALIDATION_FAILED', message: 'Validation failed.', details });
  }
  return result.data;
}
