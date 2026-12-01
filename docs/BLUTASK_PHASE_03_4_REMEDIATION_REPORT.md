# BLUTASK Phase 03.4 remediation report

**Status: PASS for the approved scope.** R1, R2, and R3 are implemented. R4 and live PostgreSQL verification are deferred exactly as approved. No Neon API calls, database connections, Docker setup, cloud resources, deployment, or business modules were performed.

## Decision status

| Decision | Status | Detail |
|---|---|---|
| R1 — `Invitation.member` composite FK | IMPLEMENTED | `(orgId, memberId) → organization_members(orgId, id)`; direct organization relation removed |
| R2 — `Team.lead` composite FK | IMPLEMENTED | `(orgId, leadId) → organization_members(orgId, id)`; direct organization relation removed |
| R3 — `Notification.recipient` composite FK | IMPLEMENTED | `(orgId, recipientId) → organization_members(orgId, id)`; direct organization relation removed |
| R4 — remaining member-reference validation trigger | DEFERRED | No trigger beyond existing audit immutability |
| Live PostgreSQL verification | DEFERRED | No local PostgreSQL, Docker daemon unavailable, no valid Neon |

## Exact foreign-key definitions

`OrganizationMember` gained the composite uniqueness that the three relations reference:

```sql
CREATE UNIQUE INDEX "organization_members_org_id_id_key"
  ON "organization_members"("org_id", "id");
```

The three relations now render as:

```sql
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_org_id_member_id_fkey"
  FOREIGN KEY ("org_id", "member_id") REFERENCES "organization_members"("org_id", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "teams" ADD CONSTRAINT "teams_org_id_lead_id_fkey"
  FOREIGN KEY ("org_id", "lead_id") REFERENCES "organization_members"("org_id", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_org_id_recipient_id_fkey"
  FOREIGN KEY ("org_id", "recipient_id") REFERENCES "organization_members"("org_id", "id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
```

Prisma side:

- `Invitation.member` → `@relation(fields: [orgId, memberId], references: [orgId, id], onDelete: Restrict)`
- `Team.lead` → `@relation("TeamLead", fields: [orgId, leadId], references: [orgId, id], onDelete: Restrict)`
- `Notification.recipient` → `@relation(fields: [orgId, recipientId], references: [orgId, id], onDelete: Restrict)`

`Organization.invitations`, `Organization.teams`, and `Organization.notifications` back-relations were removed; `OrganizationMember` retains its back-relations for these relations. `Team.leadId` remains required (`NOT NULL`) per D04 — a team always has a lead, so null leads are rejected by the column constraint, not silently allowed.

## Migration strategy

The initial migration `20251201000000_init` was confirmed still unapplied (no database has ever been connected), so it was **regenerated in place** to include R1–R3. This follows the repository policy established in Phase 03.2 for the unapplied baseline. `20251202000000_audit_append_only` was not modified. The regenerated baseline is byte-for-byte reproducible from `prisma migrate diff --from-empty --to-schema`, and the old direct `teams_org_id_fkey`, `invitations_org_id_fkey`, and `notifications_org_id_fkey` constraints are gone. **No migration was applied to any database.**

## Remaining member references (tenant helper required)

These remain single-column foreign keys and require `lib/tenant.js` verification on every write:

- `TeamMember.memberId`, `ProjectMember.memberId`
- `Project.ownerId`, `Project.stewardId`, `Project.teamId` (optional)
- `Task.creatorId`, `Task.assigneeId` (optional)
- `Subtask.assigneeId` (optional)
- `Comment.authorId`
- `CommentMention.memberId`
- `TaskStatusHistory.actorId` (optional), `AuditEvent.actorId` (optional)
- `TaskLabel.labelId`

The [integration contract](BLUTASK_PHASE_03_3_TENANT_INTEGRITY_REVIEW.md) remains mandatory: services must call `require*InOrg` inside `prisma.$transaction`.

## Tests

| Check | Result |
|---|---|
| `prisma validate` | PASS |
| `prisma generate` (`prisma-client-js`) | PASS |
| Offline migration reproducibility | PASS, byte-identical |
| ESLint | PASS, zero warnings |
| Vitest | PASS, 56 tests across 14 files |
| Next.js API production build | PASS |
| Frontend build regression | PASS |
| Playwright | PASS, 2 checks |

New tests assert the three composite FK constraint names, `OrganizationMember @@unique([orgId, id])`, the Prisma relation definitions, and the required (`NOT NULL`) team lead. These are **static schema/migration assertions**, not PostgreSQL execution: actual constraint rejection for cross-organization invitations, leads, and recipients remains covered by the [PostgreSQL verification plan](BLUTASK_PHASE_03_3_POSTGRES_VERIFICATION_PLAN.md) and is not claimed here. Existing mocked `lib/tenant.js` regression tests continue to pass.

## Files changed

**Modified:** `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/20251201000000_init/migration.sql`, `apps/api/prisma/schema.test.js`, `docs/BLUTASK_DATABASE_SCHEMA.md`, `docs/BLUTASK_PHASE_03_3_TENANT_INTEGRITY_REVIEW.md`, `docs/BLUTASK_PHASE_03_3_PHASE_GATE.md`.

**Created:** `docs/BLUTASK_PHASE_03_4_REMEDIATION_REPORT.md`.

## Remaining risks

1. Database-level execution of R1–R3 (and the existing parent/audit constraints) is unverified until an isolated PostgreSQL database is available.
2. Remaining member references depend on disciplined `lib/tenant.js` use in Phase 04/05 services.
3. Vercel build/runtime and Neon pooled-driver behavior remain unproven.

Phase 04 has not started.
