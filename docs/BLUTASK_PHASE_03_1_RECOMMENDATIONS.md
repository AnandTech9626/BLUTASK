# BLUTASK Phase 03.1 — recommendations

Prioritized remediation plan derived from the [Phase 03.1 audit](BLUTASK_PHASE_03_1_AUDIT.md). IDs match the audit. **Before Phase 04/05 work begins**, approve and schedule the production-blocking items; the rest are hardening that can be sequenced without blocking Phase 04.

## Production-blocking (fix before business modules or production database)

| ID | Recommendation | Files affected | Target phase |
|---|---|---|---|
| ISO-01 | Enforce same-organization parent and member references. Preferred: composite FKs (`@@unique([orgId,id])` + `@relation(fields:[orgId,parentId], references:[orgId,id])`) for non-null relations; for optional member references use service checks and document the exception. | `apps/api/prisma/schema.prisma`, new migration | Phase 04 (schema), Phase 05 (first business writes) |
| ISO-02 | Add a shared, `orgId`-scoped data-access helper (e.g., `lib/db.js`) that all repositories must use for tenant reads/writes; prohibit bare `findUnique` for tenant data. | `apps/api/lib/*`, future repositories | Phase 04 foundation |
| SEC-01 | Remove the `BLUTASK_ENV` development default: require explicit value, fail closed when `NODE_ENV=production` and `BLUTASK_ENV!=production`, and make `seed.mjs` require `NODE_ENV=development` **and** `BLUTASK_ENV=development`. | `apps/api/lib/env.js`, `apps/api/prisma/seed.mjs` | Phase 04 |
| PRS-01 | Add `prisma generate` before `next build` (prebuild or build script) so the generated client exists on Vercel; verify with a non-production Vercel build. | `apps/api/package.json`, possibly `vercel.json` | Phase 03 follow-up / before any Vercel deployment |

## High priority hardening

| ID | Recommendation | Target phase |
|---|---|---|
| PRS-02 | Approve the `prisma` and `@prisma/engines` build scripts (pnpm `approve-builds` or extend `onlyBuiltDependencies`) after verifying the engine binary resolves on a clean install; keep the change pinned and reviewed. | Before CI/Vercel installs |
| MIG-01 | Replace `organizations.status` string with an `OrganizationStatus` enum (`PROVISIONING`, `ACTIVE`, `SUSPENDED`) and re-generate the baseline before it is first applied. | Phase 04 schema |

## Medium hardening (pre-production)

| ID | Recommendation | Target phase |
|---|---|---|
| SEC-02 | Log only error name/code for unhandled errors, never raw driver messages. | Phase 04 |
| SEC-03 | Restrict the runtime database role to `SELECT`/`INSERT` on `audit_events` (no `UPDATE`/`DELETE`) and write audit rows transactionally. | Phase 13 security |
| SEC-04 | Add startup/migration environment-identity checks (approved endpoint pattern per `BLUTASK_ENV`). | Phase 15 deployment |
| MIG-03 | Normalize `email` and `slug` to lowercase in the service layer (or add case-insensitive unique enforcement). | Phase 04/05 |

## Low / informational

| ID | Recommendation | Target phase |
|---|---|---|
| ISO-03 | Prefer `findFirst({ where: { id, orgId } })` over `findUnique` for all tenant-scoped reads. | With ISO-02 |
| PRS-03 | Continue using `prisma-client-js` (the only JavaScript-emitting generator in Prisma 7.10.1) and track upstream deprecation so a JavaScript-compatible migration is planned if it is removed. | Ongoing |
| PRS-04 | Exercise `prisma generate`, `next build`, and a live pooled query on Vercel Node 24 in a non-production project. | Phase 15 |
| MIG-02 | Document that `updated_at` has no DB default and is app-managed. | Phase 03 docs already note; keep in runbooks |
| MIG-04 | Decide archived-team name reuse policy (accept reservation or implement rename/soft-unique logic). | Phase 05 |
| MIG-05 | Ensure notification deduplication always supplies a non-null `eventKey`. | Phase 09 |

## Sequence

1. **Phase 04 opening tasks:** ISO-02 (scoped data-access helper), SEC-01 (env fail-closed), PRS-01 (generate before build), plus ISO-01 composite-FK schema change if adopted.
2. **Before first business writes (Phase 05):** ISO-01 must be complete or the service layer must provably enforce every parent/member org check, with tests for cross-org denial.
3. **Before any production database or deployment:** MIG-01, SEC-03, SEC-04, PRS-02/PRS-04 verified on the provider.

No findings require reverting the Phase 03 schema; the baseline is structurally sound and reproducible. The gaps are enforcement and deployment-process gaps that are cheap to close now and expensive to retrofit after business modules and real data exist.
