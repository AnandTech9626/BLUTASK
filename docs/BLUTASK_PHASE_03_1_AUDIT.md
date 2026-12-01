# BLUTASK Phase 03.1 — Database foundation security & compatibility audit

Read-only audit of the Phase 03 schema, migration, backend configuration and environment handling. No source code, cloud resources, or databases were changed. Severity uses **Critical / High / Medium / Low**, and each finding states whether it blocks production.

**Headline:** `orgId` columns do **not** by themselves guarantee tenant isolation. The current schema uses single-column foreign keys plus a separate `orgId` column, and Phase 03 intentionally built no service-layer data access yet. Isolation therefore currently rests on discipline that has not yet been implemented. This must be closed before the first business module (Phase 05) and is the highest-priority finding.

## 1. Cross-organization isolation

### 1.1 What the schema actually enforces

Every tenant-bound model carries `orgId` with a foreign key to `organizations(id)` (`ON DELETE RESTRICT`). Parent and actor references are single-column foreign keys:

| Reference | Current FK | Cross-org risk |
|---|---|---|
| `TeamMember.memberId` | → `OrganizationMember.id` | A member from org B can be linked to a team in org A |
| `TeamMember.teamId` | → `Team.id` | A team in org B can be linked while `orgId` says org A |
| `Team.leadId` | → `OrganizationMember.id` | Lead can belong to another organization |
| `Project.ownerId`, `Project.stewardId` | → `OrganizationMember.id` | Owner/steward can be from another organization |
| `ProjectMember.projectId`, `.memberId` | → `Project.id`, `OrganizationMember.id` | Project/member can cross organizations |
| `Task.projectId`, `Task.creatorId`, `Task.assigneeId` | → single FKs | Task can reference a project/creator/assignee in another org |
| `Subtask.taskId`, `Subtask.assigneeId` | → single FKs | Same cross-org pattern |
| `ChecklistItem.taskId`, `Comment.taskId`, `Comment.authorId` | → single FKs | Same cross-org pattern |
| `CommentMention.commentId`, `.memberId` | → single FKs | Mention can cross organizations |
| `Label.projectId`, `ProjectMilestone.projectId` | → `Project.id` | Label/milestone can reference a foreign-org project |
| `TaskStatusHistory.taskId`, `.actorId` | → single FKs | History/actor can cross organizations |
| `Notification.recipientId` | → `OrganizationMember.id` | Notification can target a foreign-org member |
| `Invitation.memberId` | → `OrganizationMember.id` | Invitation can reference a foreign-org member |
| `AuditEvent.actorId` | → `OrganizationMember.id` | Actor can be from another organization |

Because the only database-level guarantee is that `orgId` points at *some* organization, nothing prevents `orgId`, the parent row, and the member row from disagreeing. The migration confirms this: every `FOREIGN KEY` in `20251201000000_init/migration.sql` is single-column (see lines 441–570).

### 1.2 Potentially unsafe query examples

These are the patterns that would leak across tenants if used verbatim:

```js
// Unsafe: updates any task by id, with no tenant predicate on the task or assignee.
await prisma.task.update({ where: { id: taskId }, data: { assigneeId } });

// Unsafe: trusts caller-supplied orgId while teamId/memberId may belong elsewhere.
await prisma.teamMember.create({ data: { orgId, teamId, memberId } });

// Unsafe: connects a comment to a task and author without verifying they share orgId.
await prisma.comment.create({ data: { orgId, taskId, authorId, text } });

// Unsafe: notification can be addressed to a member in another organization.
await prisma.notification.create({ data: { orgId, recipientId, category, summary } });

// Unsafe: findUnique by primary key only; org is not part of the lookup.
await prisma.project.findUnique({ where: { id: projectId } });
```

Safe alternatives must resolve the parent chain inside one transaction and use `findFirst` with the tenant predicate (Prisma `findUnique` cannot add `orgId` to a single-column unique `where`):

```js
// Safe read: findFirst with { id, orgId }, never findUnique by bare id for tenant data.
const project = await prisma.project.findFirst({ where: { id: projectId, orgId } });

// Safe write: verify every referenced row belongs to the same organization first.
await prisma.$transaction(async (tx) => {
  const [team, member] = await Promise.all([
    tx.team.findFirst({ where: { id: teamId, orgId } }),
    tx.organizationMember.findFirst({ where: { id: memberId, orgId } }),
  ]);
  if (!team || !member) throw new AppError({ status: 404, code: 'NOT_FOUND', message: 'Resource not found.' });
  return tx.teamMember.create({ data: { orgId, teamId, memberId } });
});
```

The same pattern applies to project membership, task assignment/creation, comments, mentions, notifications, invitations and audit writes. This logic must live in one shared data-access module, not be repeated per route.

### 1.3 Where composite foreign keys or constraints are needed

A staged plan, in order:

1. **Now, before business modules:** a shared scoped data-access layer (`orgId`-aware `findFirst`, `create`, `update`, `connect` helpers) that rejects missing or mismatched parent rows. This is a code change for Phase 04/05, not part of this audit.
2. **Preferred schema hardening:** add `@@unique([orgId, id])` to `OrganizationMember`, `Team`, `Project`, `Task`, `Subtask`, `ChecklistItem`, `Comment`, `Label` and `ProjectMilestone`, then replace parent references with composite relations `@relation(fields: [orgId, parentId], references: [orgId, id])` and member references with `@relation(fields: [orgId, memberId], references: [orgId, id])`. Optional references (`Task.assigneeId`, `Subtask.assigneeId`, `TaskStatusHistory.actorId`, `AuditEvent.actorId`) need care because Prisma requires all fields of an optional composite relation to be nullable; a single-column FK plus service check remains acceptable for those if documented.
3. **Later defense-in-depth:** PostgreSQL row-level security. This is deferred until the Neon pooled-driver behavior for session variables is proven; do not assume RLS works through the pooler.

## 2. Prisma 7 compatibility verification

Installed: `prisma@7.10.1`, `@prisma/client@7.10.1`, `@prisma/adapter-neon@7.10.1`, `@neondatabase/serverless@1.2.2`, `ws@8.18.3`, Node `v24.22.3`. Engine metadata reports `Query Compiler: enabled` (WASM) and a bundled schema engine.

| Item | Verification | Finding |
|---|---|---|
| Node.js 24 | `engines` allow `>=24.0`; local CLI and builds pass | OK |
| `prisma.config.mjs` | Supported extension set includes `.mjs`; CLI loaded it and reported `Loaded Prisma config` | OK |
| `.env` loading | Prisma 7 CLI loads `.env` **only** via `prisma.config.mjs` (`dotenv: false`); our config calls `process.loadEnvFile` | OK, documented |
| Schema datasource | Prisma 7 rejects `url`/`directUrl` in `schema.prisma`; config holds the Migrate URL | OK, migrated correctly |
| Generator | `prisma-client` emits TypeScript only and was rejected for the JS-only constraint; `prisma-client-js` emits JavaScript and validated | PRS-03 |
| Runtime adapter | `PrismaNeon({ connectionString })` + `neonConfig.webSocketConstructor = ws` matches installed adapter README | OK |
| Pooled vs direct | `DATABASE_URL` (pooled) for runtime adapter; `DIRECT_URL` (direct) for Migrate in config | OK |
| Build/deploy generation | `@prisma/client` has **no** postinstall that runs `prisma generate`; `apps/api` build script is only `next build` | PRS-01 |
| pnpm lifecycle policy | `onlyBuiltDependencies` does not include `prisma` or `@prisma/engines`; their engine-download postinstall is skipped on fresh installs | PRS-02 |
| Vercel runtime | Node 24.x target, `ws` + Neon adapter are Node-runtime compatible; provider execution not yet exercised | PRS-04 |

## 3. Migration review

`apps/api/prisma/migrations/20251201000000_init/migration.sql` (571 lines, 19 tables):

- **Types:** `VARCHAR(n)`, `TEXT`, `INTEGER`, `BOOLEAN`, `TIMESTAMPTZ(6)`, `DATE`, `JSONB` (`audit_events.metadata`), plus 7 enum types. Correct for the model.
- **Foreign keys:** `ON DELETE RESTRICT` on business/history rows, `SET NULL` on nullable team/assignee/actor references, `CASCADE` only on `task_labels` and `comment_mentions`. `ON UPDATE CASCADE` is Prisma's default and acceptable.
- **Unique constraints:** 10 unique indexes (slug, email, token hash, org+user membership, org+team name, team+member, project+member, project+label name, comment+mention, notification event key).
- **Indexes:** 31 total (10 unique + 21 secondary), covering the approved access patterns.
- **Defaults:** `can_create_tasks false`, role `MEMBER`, membership `INVITED`, task `TODO`/`NORMAL`, project `PLANNED`, timezone `UTC`, version `1`, credential version `0`.
- **Timestamps/dates:** instants are `TIMESTAMPTZ(6)`; deadlines/milestones are `DATE`.
- **Reproducibility:** regenerating `prisma migrate diff --from-empty --to-schema` produced a byte-identical file. The script is deterministic and safe to apply to an empty PostgreSQL database; it creates schema, types, tables, constraints and indexes in order with no destructive statements.

### Migration findings

- **MIG-01 (Medium):** `organizations.status` is `VARCHAR(32) DEFAULT 'PROVISIONING'`, inconsistent with the other enum-typed statuses and unconstrained at the database. Add an `OrganizationStatus` enum (`PROVISIONING`, `ACTIVE`, `SUSPENDED`) before production. Not production-blocking today.
- **MIG-02 (Low):** `updated_at` columns are `NOT NULL` without a database default. Prisma maintains them on writes, but any raw SQL insert must set them. Document in runbooks.
- **MIG-03 (Low):** `users.email` and `organizations.slug` uniqueness is case-sensitive. Normalize in the service layer (or use a case-insensitive type/functional unique index). Duplicate case-variant emails/slugs are currently possible.
- **MIG-04 (Low):** `teams(org_id, name)` uniqueness reserves archived team names; Prisma has no partial unique index. Accept the reservation or handle renames in service logic.
- **MIG-05 (Info):** `notifications(org_id, recipient_id, event_key)` permits multiple rows when `event_key` is null (PostgreSQL NULL semantics). Correct for non-deduplicated events; deduplication requires a non-null event key.

## 4. Security review

- **SEC-01 (High, production-blocking):** `BLUTASK_ENV` defaults to `development`. If a production process omits it, the app runs as development and the development-only seed (`seed.mjs` checks only `BLUTASK_ENV`) could execute against a production `DATABASE_URL`. Fix: require an explicit `BLUTASK_ENV` (no default) or fail closed when `NODE_ENV === 'production'` and `BLUTASK_ENV !== 'production'`; make the seed also require `NODE_ENV === 'development'`.
- **SEC-02 (Medium):** `http.js` logs `message: error?.message` for unhandled errors. A driver/provider message can contain host, role, or (rarely) connection detail. Fix: log only the error name/code for unknown errors, never the raw message.
- **SEC-03 (Medium):** `audit_events` is an ordinary table; the application role could in principle `UPDATE`/`DELETE` rows. Fix: grant the runtime role `SELECT`/`INSERT` only on audit tables (no `UPDATE`/`DELETE`), or add a trigger to block mutation, and keep audit writes in the same transaction as the business change.
- **SEC-04 (Medium):** there is no environment-identity check tying `BLUTASK_ENV` to the resolved `DATABASE_URL`/`DIRECT_URL` host. Fix: reject a startup or migration if the configured URL does not match an approved endpoint pattern for the target environment.
- **SEC-05 (Info):** `TRUSTED_WEB_ORIGINS` is parsed but unused; CORS/CSRF arrive in Phase 04. Acceptable for now.
- **Verified good:** environment schema validation, secret-key redaction (unit-tested), safe/opaque 500s, `no-store`/`X-Content-Type-Options` headers, `X-Request-Id` correlation, restrictive deletes on historical rows, `.env`/`.env.local` git-ignored, separate pooled/direct URLs, and no auth middleware pretending a user exists.

## 5. Credential hygiene — safe Neon setup process

The invalid key was not retried, not written to disk, and not printed. When approved:

1. Create a Neon API key with **minimum scope** for the task (project create/read for development only), never an organization-wide admin key.
2. Provide the key to the operator through a secrets channel, not chat; the current chat-shared value must be treated as compromised and rotated.
3. Store `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) only in `apps/api/.env` / `apps/api/.env.local`, both git-ignored, with distinct least-privilege database roles.
4. Before first use, print only masked identifiers (project/role name, endpoint region), never the password or full URL.
5. After provisioning, rotate the API key and remove any temporary key with broad scope.
6. Keep `DATABASE_URL` out of the Vercel runtime for migrations and `DIRECT_URL` out of the Vercel runtime entirely; scope secret-manager access per environment.

See [Phase 03 recommendations](BLUTASK_PHASE_03_1_RECOMMENDATIONS.md) for the prioritized remediation plan.
