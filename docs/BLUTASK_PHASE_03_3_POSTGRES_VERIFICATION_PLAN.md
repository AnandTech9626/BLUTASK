# BLUTASK Phase 03.3 — PostgreSQL verification plan

**Status: NOT EXECUTED — blocked.** No PostgreSQL server is available locally, the Docker daemon is unavailable (`docker ps` failed), and no valid Neon credentials exist. This is a repeatable procedure to run against an **isolated, throwaway** PostgreSQL database once a local server or approved development Neon project is available. It must not be run against production, and mocked tests are not a substitute.

## 0. Preconditions

- A throwaway PostgreSQL 15+ database reachable from `apps/api`.
- `DIRECT_URL` set to that database only (never production), and `DATABASE_URL` set for runtime checks.
- `prisma generate` has run, and the two migrations exist under `apps/api/prisma/migrations/`.

## 1. Procedure

Run from the repository root unless noted. Replace `<test-db-name>` and connection strings with the throwaway target.

### 1.1 Fresh database creation

Local PostgreSQL example:

```sh
createdb blutask_verify_<timestamp>   # or: dropdb --if-exists ... && createdb ...
```

Docker example (once a daemon is available):

```sh
docker run --rm -d --name blutask-pg \
  -e POSTGRES_PASSWORD=verify -e POSTGRES_DB=blutask_verify -p 54329:5432 postgres:16-alpine
```

### 1.2 Apply both migrations

```sh
cd apps/api
DIRECT_URL='postgresql://postgres:verify@127.0.0.1:54329/blutask_verify' \
  corepack pnpm exec prisma migrate deploy
```

Expected: both `20251201000000_init` and `20251202000000_audit_append_only` apply cleanly.

### 1.3 Migration status

```sh
corepack pnpm exec prisma migrate status
```

Expected: `Database schema is up to date!` and no pending migrations.

### 1.4 Composite foreign-key violation (negative)

After inserting two organizations and one team in org B, attempt to insert a `team_members` row whose `org_id` is org A but whose `team_id` is the org B team:

```sql
INSERT INTO team_members (id, org_id, team_id, member_id)
VALUES ('tm-violation', '<org-a-id>', '<org-b-team-id>', '<any-member-id>');
```

Expected: PostgreSQL raises a foreign-key violation on `team_members_org_id_team_id_fkey` and the insert fails. Repeat the same pattern for `tasks` (`org_id`/`project_id`), `comments` (`org_id`/`task_id`), `labels` (`org_id`/`project_id`), and `project_members` (`org_id`/`project_id`).

### 1.5 Valid same-organization relationship (positive)

Insert an organization, a member, a team led by that member, and a team-membership row sharing the same `org_id`:

```sql
-- org, user, member, team, then:
INSERT INTO team_members (id, org_id, team_id, member_id)
VALUES ('tm-ok', '<org-id>', '<team-id>', '<member-id>');
```

Expected: success. A subsequent duplicate `(team_id, member_id)` must fail on the unique constraint.

### 1.6 Audit UPDATE rejection

```sql
INSERT INTO audit_events (id, org_id, type) VALUES ('audit-1', '<org-id>', 'TEST');
UPDATE audit_events SET type = 'CHANGED' WHERE id = 'audit-1';
```

Expected: the `UPDATE` raises `audit_events is append-only` from `blutask_audit_append_only`.

### 1.7 Audit DELETE rejection

```sql
DELETE FROM audit_events WHERE id = 'audit-1';
```

Expected: the `DELETE` raises the same append-only exception.

### 1.8 Normal application insert behavior

Using the generated client (or direct SQL), create an org, user, member, team, project, project membership, task, comment, and notification in sequence. Expected: all succeed with the documented defaults (`role MEMBER`, `status INVITED`, `can_create_tasks false`, task `status TODO`, `priority NORMAL`, org `status PROVISIONING`).

### 1.9 Transaction rollback behavior

Open a transaction that (a) creates a valid task and (b) inserts a deliberately invalid cross-org membership, then roll back:

```sql
BEGIN;
INSERT INTO tasks (id, org_id, project_id, creator_id, title) VALUES ('task-rollback', '<org-id>', '<project-id>', '<member-id>', 'rollback me');
INSERT INTO team_members (id, org_id, team_id, member_id) VALUES ('tm-bad', '<org-a>', '<org-b-team>', '<member>');
ROLLBACK;
```

Expected: both statements are rolled back; no partial `tasks` row exists. The same check applies to future service code using `prisma.$transaction`.

### 1.10 Migration reproducibility

```sh
cd apps/api
DIRECT_URL='postgresql://postgres:verify@127.0.0.1:54329/blutask_verify' \
  corepack pnpm exec prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > /tmp/init-check.sql
diff prisma/migrations/20251201000000_init/migration.sql /tmp/init-check.sql
```

Expected: no differences. This already passed offline during Phase 03.2 and is re-run here against the live schema for completeness.

## 2. Cleanup

```sh
dropdb blutask_verify_<timestamp>     # or: docker rm -f blutask-pg
```

Confirm no rows leaked to any other database, and rotate/remove the throwaway credentials.

## 3. Reporting

Record each step's actual output, the PostgreSQL version, and whether any step behaved differently from expectation. Until every step passes against a real PostgreSQL instance, tenant integrity, audit immutability, and migration behavior remain **unverified at the database level**; unit tests and offline `migrate diff` checks do not substitute for these results.

## 4. Optional future hardening (not part of this run)

If R1–R3 from the [tenant integrity review](BLUTASK_PHASE_03_3_TENANT_INTEGRITY_REVIEW.md) are approved, add a corrective migration for the composite member FKs and re-run this plan. A PostgreSQL validation trigger for the remaining single-column member references is a separate, explicitly approved follow-up.
