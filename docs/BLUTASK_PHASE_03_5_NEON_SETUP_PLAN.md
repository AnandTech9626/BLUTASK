# BLUTASK Phase 03.5 — isolated Neon development setup plan

**Status: PREPARED — AWAITING EXPLICIT RESOURCE CREATION APPROVAL.** This document only plans the isolated development database. No Neon API calls, database connections, role creation, migration application, or cloud resource changes were made.

## 1. Inspected configuration

| File | Relevant facts |
|---|---|
| `apps/api/prisma/schema.prisma` | `provider = "postgresql"` only; no URL in the datasource (Prisma 7). `prisma-client-js` generator. Tenant/composite-FK schema from Phases 03.2–03.4. |
| `apps/api/prisma.config.mjs` | Migrate uses `DIRECT_URL` (direct, non-pooled). Loads `.env`/`.env.local` itself because Prisma 7 does not auto-load them. |
| `apps/api/package.json` | `prisma@7.10.1`, `@prisma/client@7.10.1`, `@prisma/adapter-neon@7.10.1`, `@neondatabase/serverless@1.2.2`, `ws@8.18.3`, Node 24.x. Scripts: `db:generate`, `db:validate`, `db:migrate`, `db:deploy`, `db:studio`; `build` = `prisma generate && next build`. |
| `apps/api/.env.example` | Requires `BLUTASK_ENV`, `NODE_ENV`, `TRUSTED_WEB_ORIGINS`, optional `DB_HOST_ALLOWLIST`, `DATABASE_URL` (pooled), `DIRECT_URL` (direct), optional `SEED_DEV_DATABASE`. |
| `docs/BLUTASK_DATABASE_SETUP.md` | Documented pooled-vs-direct separation and Prisma 7 specifics. |
| `docs/BLUTASK_DEPLOYMENT_REQUIREMENTS.md` | Development/Preview/Production must be separate Neon projects, roles and credentials; runtime uses pooled TLS, Migrate uses direct TLS; least privilege. |
| `docs/BLUTASK_PHASE_03_3_POSTGRES_VERIFICATION_PLAN.md` | Ten-step isolated verification; deferred until a database exists. |
| `docs/BLUTASK_PHASE_03_4_REMEDIATION_REPORT.md` | R1–R3 composite FKs implemented; live execution unverified. |

## 2. Required environment variables

| Variable | Value shape | Used by | Notes |
|---|---|---|---|
| `DATABASE_URL` | `postgresql://app_runtime:<password>@<project>-pooler.<region>.aws.neon.tech/<db>?sslmode=require` | Next.js runtime via `PrismaNeon` adapter | Pooled; least-privilege application role; SSL required. |
| `DIRECT_URL` | `postgresql://<owner-role>:<password>@ep-<id>.<region>.aws.neon.tech/<db>?sslmode=require` | Prisma Migrate only | Direct; owner/migrator role; never add to the Vercel runtime. |
| `BLUTASK_ENV` | `development` | Runtime env validation | Required, no default. |
| `NODE_ENV` | `development` locally | Runtime | Next.js sets this in production builds. |
| `DB_HOST_ALLOWLIST` | comma-separated hostnames (optional) | `lib/env.js` fail-closed check | Set to the exact Neon pooled+direct hostnames for defense-in-depth. |
| `SEED_DEV_DATABASE` | `true` only for the dev seed | `prisma/seed.mjs` | Seed also requires `BLUTASK_ENV=development` and `NODE_ENV=development`. |

## 3. Proposed Neon resources

### 3.1 Project

- **Name:** `blutask-dev` (unambiguous, development only).
- **Purpose:** isolated development database; synthetic data only; never production.
- **Region:** choose the region nearest the eventual Vercel function region to minimize latency. Region cannot be changed after creation, so confirm the Vercel region first. Do not assume availability; select from the regions Neon currently lists for the account.
- **PostgreSQL version:** PostgreSQL **16** (recommended) or **17**, subject to what Neon offers for new projects. Prisma 7's PostgreSQL connector supports modern PostgreSQL; confirm the exact version in the Neon create dialog rather than assuming.
- **Compute/branch:** one development branch (Neon's default branch); autosuspend enabled for idle compute.

### 3.2 Database and roles

- **Database:** a named development database (e.g., `blutask`). Neon creates a default `neondb`; either is acceptable, but use one consistent name in both connection strings.
- **`migrator` (owner):** Neon automatically creates a project owner role that owns the database and can run DDL. Use this owner role for `DIRECT_URL` (Prisma Migrate). Neon does **not** create a role literally named `migrator`; the plan maps the Neon owner role to the "migrator" duty. Do not use the owner credentials in the application.
- **`app_runtime`:** **not** auto-created; provision via SQL as the owner. Grants: `SELECT`, `INSERT`, `UPDATE` on business tables; `SELECT`, `INSERT` only on `audit_events`; `USAGE` on sequences; no DDL, no ownership, no `TRIGGER` on `audit_events`, no `CREATEROLE`/`SUPERUSER`.
- **`report_reader`:** **not** auto-created; provision via SQL as the owner. Grants: `SELECT` only on report-relevant tables.

### 3.3 Connection configuration

- **Runtime (pooled):** `app_runtime` over Neon's pooled host (`-pooler.` hostname). The Neon driver adapter (`@prisma/adapter-neon` + `ws`) uses this.
- **Migrations (direct):** owner role over the direct host (`ep-…`). Prisma Migrate must not run through the pooler.
- **SSL:** both URLs use `?sslmode=require` (Neon requires TLS).
- **Host allowlist:** set `DB_HOST_ALLOWLIST` to the exact pooled and direct hostnames once known, so startup fails closed on a mismatched endpoint.

### 3.4 Post-creation SQL (run once, as the Neon owner role)

These are the provisioning statements to apply after the project exists; they are **not** executed now.

```sql
-- Least-privilege application role
CREATE ROLE app_runtime LOGIN PASSWORD '<generated>';
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO app_runtime;
REVOKE UPDATE, DELETE, TRUNCATE ON audit_events FROM app_runtime;
GRANT SELECT, INSERT ON audit_events TO app_runtime;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO app_runtime;

-- Read-only reporting role
CREATE ROLE report_reader LOGIN PASSWORD '<generated>';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO report_reader;
```

Adjust `GRANT ... ON ALL TABLES` to run again after future migrations add tables (or use Neon's schema-level privileges consistently). The audit immutability guarantee depends on `app_runtime` lacking ownership/`TRIGGER`/DDL/`SUPERUSER`.

## 4. Cost and plan assumptions

Do not rely on unverified pricing. Neon free-tier availability, included storage/compute, and region list depend on the account and current plan; confirm in the Neon console before creation. This plan assumes the smallest development compute that Neon allows, with autosuspend, and is expected to be free or minimal — but that is a **claim to verify**, not a guarantee.

## 5. Secret handling

- **Never share connection strings or the Neon API key in chat.** The user configures credentials directly.
- Local runtime and CLI: create `apps/api/.env` (Prisma CLI) and `apps/api/.env.local` (Next.js runtime) with the values above. Both remain git-ignored (`.env`, `.env.*`, with `.env.example` explicitly allowed).
- Neon API key (`napi_…`) is only for the Neon Console/CLI provisioning step; store it outside the repository (shell environment or the Neon CLI's own config) and rotate it after provisioning.
- `DIRECT_URL` stays out of the Vercel runtime and out of logs/screenshots; `DATABASE_URL` stays out of Migrate logs where possible.
- Production and preview must use separate Neon projects, roles, and credentials; the development credentials must be unusable against any other environment.

## 6. Cleanup strategy

- This is a disposable development project: pause or delete `blutask-dev` when no longer needed.
- Drop `app_runtime` and `report_reader` and rotate the owner password if the project is retained but the machine/credentials change.
- Remove `apps/api/.env` / `.env.local` values before sharing the machine; re-run the [verification plan](BLUTASK_PHASE_03_3_POSTGRES_VERIFICATION_PLAN.md) against a fresh throwaway database rather than accumulating state.

## 7. Risks and safeguards

| Risk | Safeguard |
|---|---|
| Dev credentials reaching production | Separate Neon project; `DB_HOST_ALLOWLIST`; env labels fail closed; never share creds between environments |
| Migrations over the pooler | `prisma.config.mjs` uses `DIRECT_URL` (direct) only |
| Application role mutating audit rows | `app_runtime` has SELECT/INSERT only on `audit_events`, no ownership/TRIGGER/DDL |
| Over-privileged roles | `report_reader` is SELECT-only; `app_runtime` has no DDL/CREATEROLE/SUPERUSER |
| Cross-org writes | Composite FKs (R1–R3 + parent hierarchy) enforced at the database once migrated |
| Seed in production | Seed requires development env + `SEED_DEV_DATABASE=true` |

## 8. Approval gate — required before any action

Before I create anything, the user must explicitly approve:

1. Project name `blutask-dev`.
2. The selected **region** (after confirming the Vercel region).
3. The selected **PostgreSQL version** (16 or 17, per Neon's current offerings).
4. Database name (`blutask` or `neondb`).
5. Using the Neon **owner role for migrations** and creating `app_runtime` + `report_reader` via the SQL above.
6. Enabling autosuspend and the chosen plan (verify free-tier/limits in the console).
7. Where the API key and connection strings will be stored locally (git-ignored `.env`/`.env.local`, or an approved secrets manager).

**Unresolved questions:** Vercel deployment region (to choose Neon region), Neon account plan/free-tier status, and whether the user will create the project in the Neon Console themselves (recommended) or provide a scoped `napi_…` key for CLI provisioning.

No resources were created. Next step requires your explicit go-ahead with the above choices.
