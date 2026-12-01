# BLUTASK database setup — Phase 03

## Status

**Live database verification is pending.** The Neon API key supplied during this phase returned `401` and does not match Neon's `napi_…` key format, so no Neon projects, databases, branches, or credentials were created, modified, or deleted. Everything below is configured and validated offline; the baseline migration exists but has not been applied.

## Required connection settings

| Variable | Purpose | Consumer | Notes |
|---|---|---|---|
| `DATABASE_URL` | Pooled Neon connection | Next.js runtime via `PrismaNeon` adapter | Least-privilege application role |
| `DIRECT_URL` | Direct Neon connection | Prisma Migrate only | Separate migration role; never add to Vercel runtime |
| `BLUTASK_ENV` | Environment label | Runtime env validation | `development` / `test` / `preview` / `production` |
| `TRUSTED_WEB_ORIGINS` | Exact allowed browser origins | Reserved for Phase 04 CORS | Comma-separated exact origins |

Copy `apps/api/.env.example` to `apps/api/.env` (CLI) and `apps/api/.env.local` (runtime) and fill only the target environment's values. Both files are git-ignored.

## Pooled versus direct

- **Pooled** (`...-pooler....neon.tech`, PgBouncer/transaction mode): used by the application for many short-lived queries. Ideal for serverless/Next.js because it reduces connection churn.
- **Direct** (`...neon.tech:5432`): full PostgreSQL connection used for schema changes, `prisma migrate`, and administrative CLI work. Prisma Migrate must not run over the pooled endpoint.

## Prisma 7 specifics verified in this phase

Prisma 7 changed configuration in ways that outdated examples do not reflect:

1. `schema.prisma` datasource no longer accepts `url`/`directUrl`; only `provider = "postgresql"` belongs there.
2. Migrate connection configuration lives in `prisma.config.mjs` (`datasource.url`), not the schema.
3. The CLI does not auto-load `.env`; `prisma.config.mjs` loads `.env`/`.env.local` itself.
4. The new `prisma-client` generator emits TypeScript only, which conflicts with this repository's strict JavaScript constraint. The validated choice is the legacy **`prisma-client-js`** generator, which emits JavaScript into `node_modules/@prisma/client` and is imported from `@prisma/client`.
5. The runtime client must be constructed with the Neon driver adapter and a `ws` WebSocket constructor.

## Commands

Run from the monorepo root:

```sh
corepack pnpm --filter @blutask/api db:validate   # prisma validate (offline)
corepack pnpm --filter @blutask/api db:generate   # prisma generate (offline)
corepack pnpm --filter @blutask/api db:migrate    # create/apply migrations (needs DIRECT_URL)
corepack pnpm --filter @blutask/api db:deploy     # apply committed migrations (needs DIRECT_URL)
corepack pnpm --filter @blutask/api db:studio     # inspect a configured database
```

## Migration workflow

1. Edit `apps/api/prisma/schema.prisma`.
2. `prisma validate` and `prisma generate`.
3. With a development `DIRECT_URL` set, run `db:migrate` to create and apply a new migration locally, or `db:deploy` to apply the committed baseline.
4. Review the generated SQL before committing. The baseline migration was generated offline and must not be considered applied until `db:deploy` succeeds against an approved development database.

## Seed strategy

`apps/api/prisma/seed.mjs` is development-only. It refuses to run unless `BLUTASK_ENV=development`, exits harmlessly when `DATABASE_URL` is absent, and otherwise upserts the single `dev` organization. Member/team/project fixtures are intentionally omitted until later phases provide those flows.

## Environment isolation requirements

- Development, preview, and production must use separate Neon projects, roles, and credentials.
- Never reuse production secrets in development or CI; `DATABASE_URL` and `DIRECT_URL` are environment-specific.
- The runtime must reject or ignore `DIRECT_URL`; migrations must not run during application builds or on every instance start.
- Before any live connection, confirm the resolved Neon endpoint matches the intended environment and is not a production resource.
