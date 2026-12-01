# BLUTASK Phase 03.2 remediation report

Remediation of the Phase 03.1 findings. Each finding is marked FIXED, PARTIALLY FIXED, or DEFERRED. No Neon connection, cloud resource, or live database was touched; the initial migration was still unapplied, so it was regenerated in place (documented below) rather than producing a corrective migration.

## Finding status

| ID | Finding | Status | Notes |
|---|---|---|---|
| ISO-01 | Tenant relationship integrity | PARTIALLY FIXED | Parent-hierarchy references now use composite `(orgId, parentId)` foreign keys at the database level. Required and optional member references remain single-column FKs with organization verification in `lib/tenant.js` (see limitation below). |
| ISO-02 | Organization-scoped data access | FIXED | `lib/tenant.js` provides `requireOrgContext`, `scopeByOrg`, and `require{Member,Team,Project,Task}InOrg`. Missing context fails closed; cross-org references resolve as not-found. |
| SEC-01 | Environment and seed protection | FIXED | `BLUTASK_ENV` is required (no default); development identity is rejected in production; seed requires `BLUTASK_ENV=development`, `NODE_ENV=development` and `SEED_DEV_DATABASE=true`. |
| PRS-01 | Prisma Client generation | FIXED | `apps/api` build runs `prisma generate && next build`. A clean frozen-lockfile install confirmed the generated client was absent after install and regenerated at build time. |
| PRS-02 | Prisma lifecycle scripts | FIXED | `pnpm-workspace.yaml` `onlyBuiltDependencies` now includes `prisma` and `@prisma/engines`; both scripts ran on a clean install. |
| MIG-01 | Organization status representation | FIXED | `OrganizationStatus` enum (`PROVISIONING`, `ACTIVE`, `SUSPENDED`) replaces the unconstrained string. |
| SEC-02 | Raw error messages in logs | FIXED | `http.js` now logs only the error code (known errors) or error name (unknown errors), never raw messages. |
| SEC-03 | Audit-event append-only | FIXED | New migration adds a trigger that raises on any `UPDATE`/`DELETE` of `audit_events`. Live execution is pending a database. |
| SEC-04 | Environment identity vs database URLs | FIXED | `DB_HOST_ALLOWLIST` validates configured URL hostnames when set; covered by tests. |
| P2 — updatedAt | App-managed timestamps | FIXED | `@default(now())` added to every `updatedAt`; migration now emits `DEFAULT CURRENT_TIMESTAMP`. |
| P2 — email/slug case | Case-insensitive uniqueness | PARTIALLY FIXED | `lib/normalize.js` canonicalizes email/slug; write paths must use it (Phase 04/05). DB-level case-insensitive index deferred. |
| P2 — archived-name reservation | Team name reuse | DEFERRED | Product decision for Phase 05; Prisma has no partial unique index. |
| P2 — generator tracking | `prisma-client-js` status | FIXED | Pinned and documented; tracked against future Prisma releases because the new generator is TypeScript-only. |

## What changed for ISO-01

Composite foreign keys now enforce same-organization parents for the hierarchy:

- `TeamMember → Team (orgId, teamId) → (orgId, id)`
- `ProjectMember → Project (orgId, projectId) → (orgId, id)`
- `Task → Project (orgId, projectId) → (orgId, id)`
- `Subtask`, `ChecklistItem`, `Comment`, `TaskStatusHistory` → `Task (orgId, taskId) → (orgId, id)`
- `Label`, `ProjectMilestone` → `Project (orgId, projectId) → (orgId, id)`
- `CommentMention` → `Comment (orgId, commentId) → (orgId, id)`
- `TaskLabel` → `Task (orgId, taskId) → (orgId, id)`

`Team`, `Project`, `Task`, and `Comment` gained `@@unique([orgId, id])` to be valid composite references.

**Documented limitation:** Prisma allows a scalar column to participate in only one relation, and optional composite relations require all fields to be optional. Therefore member references (`Team.leadId`, `Project.ownerId`/`stewardId`, `Task.creatorId`/`assigneeId`, `Subtask.assigneeId`, `Comment.authorId`, `CommentMention.memberId`, `Notification.recipientId`, `Invitation.memberId`, `TaskStatusHistory.actorId`, `AuditEvent.actorId`, `Project.teamId`) remain single-column foreign keys. Their organization equality is enforced through `lib/tenant.js` verification helpers inside transactions. Phase 04/05 services must use those helpers on every write; this is now a concrete, testable requirement rather than an unstated convention.

## Migration status

- `20251201000000_init/migration.sql` was regenerated in place because it had never been applied to any database (556 lines, 19 tables, composite FKs, `OrganizationStatus` enum, `updated_at` defaults). Regeneration is byte-for-byte reproducible from `prisma migrate diff --from-empty --to-schema`.
- `20251202000000_audit_append_only/migration.sql` was added for SEC-03.
- **No migration was applied to any database.** Real PostgreSQL constraint/trigger execution is pending an approved isolated database.

## Files changed

**Modified:** `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/20251201000000_init/migration.sql`, `apps/api/prisma/seed.mjs`, `apps/api/lib/env.js`, `apps/api/lib/http.js`, `apps/api/lib/env.test.js`, `apps/api/prisma/schema.test.js`, `apps/api/package.json`, `apps/api/.env.example`, `pnpm-workspace.yaml`, `scripts/verify.mjs`, `playwright.config.js`, `vitest.config.js`.

**Created:** `apps/api/prisma/migrations/20251202000000_audit_append_only/migration.sql`, `apps/api/lib/tenant.js`, `apps/api/lib/normalize.js`, `apps/api/lib/tenant.test.js`, `apps/api/lib/normalize.test.js`.

## Verification results

| Check | Result |
|---|---|
| `prisma validate` | PASS |
| `prisma generate` (`prisma-client-js`) | PASS |
| Baseline migration reproducibility (`migrate diff` byte comparison) | PASS, identical |
| Clean `pnpm install --frozen-lockfile` | PASS; generated client absent after install, regenerated by the build step |
| Prisma lifecycle scripts on clean install | PASS (`@prisma/engines` postinstall, `prisma` preinstall) |
| ESLint | PASS, zero warnings |
| Vitest | PASS, 52 tests across 14 files |
| Next.js API production build | PASS (`prisma generate && next build`) |
| Frontend build regression | PASS |
| Playwright | PASS, 2 checks |

**Test nature:** `tenant.test.js` and cross-organization denial tests use mocked Prisma transaction objects, not a live database. No real PostgreSQL integration tests ran because no PostgreSQL server is available locally, the Docker daemon is unavailable, and no valid Neon credentials exist. Schema/migration assertions are static/offline.

## Remaining production blockers

1. **Live database verification** — valid Neon credentials and an approved development database are still required to apply migrations and prove composite-FK and audit-trigger behavior against PostgreSQL.
2. **Member-reference organization checks** — `lib/tenant.js` helpers exist and are tested, but Phase 04/05 business services must actually invoke them inside transactions.
3. **Audit role grants** — the append-only trigger is committed, but provisioning must also grant the runtime role only `SELECT`/`INSERT` on `audit_events` (no `UPDATE`/`DELETE`).
4. **Case-insensitive uniqueness at DB level** — deferred; service normalization is the interim control.

Phase 04 has not started.
