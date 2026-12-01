# BLUTASK Phase 03.2 security review

Post-remediation review of the database and backend foundation. Findings are marked FIXED, PARTIALLY FIXED, or DEFERRED with the remaining risk and required follow-up. No authentication, authorization middleware, or business modules were introduced.

## Tenant isolation

| Control | Status | Detail |
|---|---|---|
| Composite parent foreign keys | FIXED | Child → parent references now include `orgId`, so a task cannot reference another organization's project, a comment cannot reference another organization's task, and team/project membership rows cannot reference another organization's container. |
| Organization-scoped data access | FIXED | `lib/tenant.js` requires an explicit organization context, merges `orgId` into reads, and treats cross-org member/team/project/task references as not-found. |
| Member-reference organization equality | PARTIALLY FIXED | `lead`, `owner`, `steward`, `creator`, `assignee`, `author`, `member`, `recipient`, `actor`, and optional `teamId` are single-column FKs. Verification helpers exist and are unit-tested, but no business write path exists yet to consume them. Phase 04/05 services must call them transactionally. |
| Client orgId trust | FIXED (by design) | `requireOrgContext` consumes trusted context supplied by future authentication middleware; nothing reads client-provided orgId as membership proof. |

**Residual risk:** a buggy future service could still link a member from org A to a team in org B if it skips `requireMemberInOrg`. This is mitigated by the required pattern, tests, and review, but it is not a database constraint. Full DB-level enforcement for member references would require duplicate organization columns or row-level security, both deferred until pooled-driver behavior is proven.

## Environment and secrets

| Control | Status | Detail |
|---|---|---|
| Required environment identity | FIXED | `BLUTASK_ENV` is required; missing/invalid values fail startup. |
| Production/development confusion | FIXED | `NODE_ENV=production` with `BLUTASK_ENV=development` is rejected. |
| Seed protection | FIXED | Seed requires development environment **and** `SEED_DEV_DATABASE=true`. |
| Database host allowlist | FIXED | `DB_HOST_ALLOWLIST` rejects unexpected URL hosts when configured. |
| Secret git hygiene | FIXED | `.env`/`.env.local` remain git-ignored; `.env.example` has placeholders only. |
| Chat-shared Neon key | FIXED (process) | Not retried, not stored; must be rotated before any use. |

## Logging and errors

| Control | Status | Detail |
|---|---|---|
| Secret redaction | FIXED | `logger` redacts secret-like keys recursively (tested). |
| No raw error messages | FIXED | `http.js` logs only error code/name for server failures; raw driver messages never reach logs. |
| Safe client errors | FIXED | Opaque 500s, stable 4xx codes, bounded validation details, `X-Request-Id` correlation. |

## Audit integrity and database access

| Control | Status | Detail |
|---|---|---|
| Append-only audit | FIXED (pending live execution) | `20251202000000_audit_append_only` trigger raises on `UPDATE`/`DELETE`. Not yet run against PostgreSQL. |
| Audit role grants | DEFERRED | Runtime role must be provisioned with `SELECT`/`INSERT` only on `audit_events`; document in the deployment runbook. |
| Restrictive deletes | FIXED | Business/history rows use `RESTRICT`/`SET NULL`; cascade only on join tables. |
| Pooled/direct separation | FIXED | `DATABASE_URL` (runtime adapter) vs `DIRECT_URL` (Migrate) unchanged. |

## Build and deployment

| Control | Status | Detail |
|---|---|---|
| Client generation | FIXED | `prisma generate && next build`; proven on a clean frozen install. |
| pnpm lifecycle allowlist | FIXED | Only `workerd`, `prisma`, and `@prisma/engines` are allowed to run install scripts. |
| Runtime identity for start/tests | FIXED | `playwright.config.js` supplies `BLUTASK_ENV=test` to `next start`; `scripts/verify.mjs` supplies it to build/lint/test. |

## Deferred or environment-dependent

1. Row-level security (requires proving session-variable behavior through the Neon pooler).
2. Database-level case-insensitive email/slug uniqueness (service normalization is the interim control).
3. Real PostgreSQL execution of composite-FK and audit-trigger behavior (no isolated database available).
4. Vercel/Neon provider verification (still pending valid credentials and a non-production deployment).

## Conclusion

The foundation now fails closed on environment identity, enforces parent-hierarchy tenancy at the database, centralizes organization-scoped access, protects audit rows from ordinary mutation, and no longer depends on a locally pre-generated Prisma client. Remaining work is the disciplined use of the tenant helpers in Phase 04/05 services and live database/provider verification. No production blocker remains that can be resolved without a valid, approved database environment.
