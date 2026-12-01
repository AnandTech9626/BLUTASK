const SECRET_KEY = /(password|passwd|token|secret|authorization|cookie|session|database_url|direct_url|connection|api[-_]?key)/i;

function redact(value, depth = 0) {
  if (value == null || depth > 6) return value == null ? value : '[REDACTED]';
  if (Array.isArray(value)) return value.map((entry) => redact(entry, depth + 1));
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
      key,
      SECRET_KEY.test(key) ? '[REDACTED]' : redact(entry, depth + 1),
    ]));
  }
  return value;
}

function emit(level, message, meta) {
  const entry = { level, message, time: new Date().toISOString() };
  if (meta !== undefined) entry.data = redact(meta);
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (message, meta) => emit('info', message, meta),
  warn: (message, meta) => emit('warn', message, meta),
  error: (message, meta) => emit('error', message, meta),
};
