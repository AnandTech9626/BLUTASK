// Canonical forms for case-sensitive unique columns (users.email, organizations.slug).
// Every write path must use these; the database unique constraint is case-sensitive.
export function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase();
}

export function normalizeSlug(slug) {
  return String(slug ?? '').trim().toLowerCase();
}
