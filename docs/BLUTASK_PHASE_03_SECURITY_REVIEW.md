# BLUTASK Phase 03 security review

Scope: database schema and backend foundation only. Authentication, sessions, CSRF, CORS enforcement, and authorization middleware are intentionally **not** implemented in this phase (Phase 04). D03 password recovery and MFA remain deferred.

## Implemented controls

| Control | Implementation and evidence |
|---|---|
| Strict input validation | Zod contracts and `parseOrThrow`; invalid fields produce `422 VALIDATION_FAILED` with bounded, non-echoing details. `env.js` validates configuration at startup. |
| Safe error responses | `AppError` catalogue plus `errorResponse`: known errors are typed and stable; unknown errors return an opaque `500` so internals are not disclosed. `X-Request-Id` supports correlation without exposing secrets. |
| No sensitive values in logs | `logger` recursively redacts secret-like keys (`password`, `token`, `secret`, `authorization`, `cookie`, `database_url`, `direct_url`, `connection`, `api_key`). Redaction is unit-tested. |
| Environment secret handling | `.env`/`.env.local` are git-ignored; `.env.example` contains placeholders only. Prisma CLI config loads local env explicitly; `DATABASE_URL` (runtime) and `DIRECT_URL` (migrate) are separate. |
| Organization-scoped data access | Every tenant-bound model carries `orgId`; indexes are org-first; data-access queries are intended to be scoped by `orgId`. Cross-org member references are checked at the service layer. Enforced by tests and documented as the access boundary. |
| Authorization-ready boundaries | Role/status/access enums and `ProjectMember.canCreateTasks` (default false, D06) are modeled; no fake authenticated-user middleware was added. Services are the designated future enforcement point. |
| Secure database access | Neon driver adapter with pooled runtime URL; Migrate uses the direct URL only from a trusted runner. The schema uses restrictive deletes on business/audit records; only join tables cascade. |
| Safe transaction handling | Multi-record invariants (revocation + reassignment, last-`ADMIN`, completion) are specified for transactional service methods in Phase 04+; Phase 03 does not execute them without an authorized actor context. |
| Data minimization | `AuditEvent.metadata` is redacted JSON; comments/tokens/credentials are never logged; liveness and readiness expose no credentials, hosts, or schema detail. |

## Deferred (not implemented here)

- Authentication, HTTP-only sessions, CSRF tokens, exact-origin CORS and cookie configuration (Phase 04).
- Password reset, MFA factor, and recovery design (D03 deferred).
- Rate limiting, abuse controls, and audit retention tuning (later phases).
- File upload security (D10 deferred).
- Report/export metrics and suppression (D11 deferred).

## Residual risks and required follow-up

1. **Member-reference organization equality** (lead/owner/steward/creator/assignee/author/member/recipient/actor and the optional project→team link) still uses single-column foreign keys; Phase 03.2 added `lib/tenant.js` verification helpers and tests, but the equality is enforced in code, not by a composite foreign key. Phase 04/05 services must use those helpers transactionally. Database-level composite member references would require duplicate organization columns; row-level security is the alternative and remains deferred.
2. **Row-level security** is not enabled; pooled Neon connections complicate RLS session variables. Re-evaluate as defense-in-depth after the pooled driver behavior is proven.
3. **Neon credentials were not verified.** The supplied API key failed authentication and had the wrong prefix, so no live database tests, connection tests, or migration application occurred. A valid `napi_…` key (or approved connection strings) and explicit approval are required before any Neon resource is created.
4. **Secrets shared in chat** must be treated as compromised and rotated. The rejected key was never written to the repository.
5. **Prisma build scripts** (`@prisma/engines`, `prisma`) were ignored by pnpm's dependency lifecycle policy, yet validation/generation succeeded with the shipped WASM query compiler and schema engine. Confirm engine behavior on Vercel's Node 24 runtime during provider verification.

## Verification performed

- `prisma validate` PASS; offline migration diff regenerated and matched the committed baseline.
- ESLint PASS; 38 unit/component tests PASS across 12 files, including redaction, env failure, safe-error mapping, schema tenancy, D06 default, and restrictive-delete assertions.
- Next.js production build PASS; frontend build regression PASS; existing Playwright browser checks PASS; live smoke returned health 200 and readiness 503 (no database).

No production or preview systems, credentials, or data were accessed or changed.
