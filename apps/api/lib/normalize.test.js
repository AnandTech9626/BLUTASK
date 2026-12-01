import { describe, expect, it } from 'vitest';
import { normalizeEmail, normalizeSlug } from './normalize.js';

describe('normalization', () => {
  it('lowercases and trims emails', () => {
    expect(normalizeEmail('  User@Example.COM ')).toBe('user@example.com');
  });

  it('lowercases and trims slugs', () => {
    expect(normalizeSlug('  ACME-Workspace ')).toBe('acme-workspace');
  });

  it('handles empty input safely', () => {
    expect(normalizeEmail(null)).toBe('');
    expect(normalizeSlug(undefined)).toBe('');
  });
});
