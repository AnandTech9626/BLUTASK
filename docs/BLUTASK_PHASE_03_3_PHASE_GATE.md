# BLUTASK Phase 03.3 — phase gate

Read-only readiness assessment. This document defines what must be true — and what must be decided — before Phase 04 (authentication) and Phase 05 (first business writes) begin. It does not authorize Phase 04.

## Current verified state

| Area | State |
|---|---|
| Parent-hierarchy tenant isolation | DB-enforced via composite `(orgId, parentId)` foreign keys (Phase 03.2) |
| Organization-scoped data access | `lib/tenant.js` present and unit-tested (mocked transaction objects) |
| Environment fail-closed | `BLUTASK_ENV` required; prod+dev rejected; seed double-gated |
| Prisma generation on clean install | Verified (`prisma generate && next build`) |
| Schema/migration offline validity | `prisma validate`, `prisma generate`, `migrate diff` reproducibility all PASS |
| Real PostgreSQL constraint/trigger behavior | **Unverified** — no local PostgreSQL, Docker daemon unavailable, no valid Neon |
| Member-reference org equality | Service-layer only (`lib/tenant.js`); not yet wired into any write path because no business writes exist |

## Gate criteria for Phase 04

Phase 04 may start only when:

1. A valid, isolated development PostgreSQL database is approved and available, **or** the product owner explicitly defers live database verification to a later gate while accepting the residual risk. (Recommended: do not defer.)
2. The [PostgreSQL verification plan](BLUTASK_PHASE_03_3_POSTGRES_VERIFICATION_PLAN.md) has been executed end-to-end against an isolated database and all steps passed.
3. The audit-role provisioning below is applied to that database.
4. `lib/tenant.js` is the sole path for organization-scoped reads and reference verification; Phase 04 auth middleware supplies `context.organizationId`, never client input.
5. R1–R3 are implemented in Phase 03.4; R4 remains deferred, and `lib/tenant.js` remains mandatory for the remaining member references.

## Gate criteria for Phase 05 (first business writes)

Additional to the above:

6. Every create/update/assign/comment/notify/audit write runs inside `prisma.$transaction` and calls the matching `require*InOrg` helper for each referenced id (see the [integration contract](BLUTASK_PHASE_03_3_TENANT_INTEGRITY_REVIEW.md)).
7. Authorization (role/permission) is enforced above organization scoping, not confused with it.

## Decision status

- **R1 — Invitation composite FK:** **IMPLEMENTED** in Phase 03.4. `Invitation.member` is `(orgId, memberId) → organization_members(orgId, id)`; the direct organization relation was removed.
- **R2 — Team lead composite FK:** **IMPLEMENTED** in Phase 03.4. `Team.lead` is `(orgId, leadId) → organization_members(orgId, id)`; the direct organization relation was removed.
- **R3 — Notification recipient composite FK:** **IMPLEMENTED** in Phase 03.4. `Notification.recipient` is `(orgId, recipientId) → organization_members(orgId, id)`; the direct organization relation was removed.
- **R4 — Validation trigger for remaining member references:** **DEFERRED**. No trigger beyond the existing audit-immutability work is added; the remaining single-column references stay protected by `lib/tenant.js` validation in services.

R1–R3 added `OrganizationMember @@unique([orgId, id])` and were regenerated into the still-unapplied baseline migration; no database was touched.

## Audit-role provisioning

Three roles separate duties. Apply at provisioning time (the `migrator` or operator runs these); never grant more than stated.

| Role | Purpose | Privileges | Must NOT have |
|---|---|---|---|
| `migrator` | Owns the schema, runs `prisma migrate deploy` with `DIRECT_URL` | `OWNER` of all tables; DDL on `public`; `ALL` on its own objects | Never used by the application runtime |
| `app_runtime` | Runtime application queries | `SELECT`, `INSERT`, `UPDATE` on business tables; `SELECT`, `INSERT` only on `audit_events`; `USAGE` on sequences | `UPDATE`/`DELETE`/`TRUNCATE` on `audit_events`; DDL; table ownership; `TRIGGER` on `audit_events`; `CREATEROLE`; `SUPERUSER` |
| `report_reader` | Read-only reporting/analytics tooling | `SELECT` only on report-relevant tables | Any write, DDL, ownership |

Illustrative grants (run as `migrator`/operator):

```sql
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO app_runtime;
REVOKE UPDATE, DELETE, TRUNCATE ON audit_events FROM app_runtime;
GRANT SELECT, INSERT ON audit_events TO app_runtime;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO app_runtime;

GRANT SELECT ON ALL TABLES IN SCHEMA public TO report_reader;
```

**Immutability guarantee:** because `audit_events` is owned by `migrator` and `app_runtime` lacks ownership, `TRIGGER`, DDL, and `SUPERUSER`, the runtime role cannot `UPDATE`, `DELETE`, `TRUNCATE`, or disable the `audit_events_append_only` trigger. The trigger remains a defense-in-depth layer on top of this privilege separation.

## Blockers

1. **Live database verification** — Docker daemon unavailable, no local PostgreSQL, no valid Neon key. Cannot run the verification plan.
2. **Live database verification** — Docker daemon unavailable, no local PostgreSQL, no valid Neon key. Cannot run the verification plan (deferred).
3. **R4 remains deferred** — remaining single-column member references are protected by `lib/tenant.js`, not database constraints.
4. **Provider verification** — Vercel build/runtime and Neon pooled behavior remain unproven until valid credentials and a non-production deployment exist.

Status: **PARTIAL (ready pending database access and R1–R3 decisions).** No source, migration, cloud, or database changes were made in Phase 03.3.
