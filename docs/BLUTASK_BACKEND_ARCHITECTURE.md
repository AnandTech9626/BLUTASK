# BLUTASK backend architecture — Phase 03

Phase 03 establishes the API foundation without authentication or business CRUD. Route handlers stay thin; the only implemented routes are liveness and readiness. The modules below are the shared plumbing that Phase 04+ modules will build on.

## Layout

```text
apps/api/
├── app/api/v1/
│   ├── health/route.js   # liveness, independent of the database
│   └── ready/route.js    # readiness, performs SELECT 1 when a database is configured
├── lib/
│   ├── env.js            # Zod-validated environment configuration
│   ├── logger.js         # structured, secret-redacting logger
│   ├── errors.js         # AppError and stable error catalogue
│   ├── http.js           # JSON envelope, error responses, request ids, error wrapper
│   ├── validation.js     # Zod → 422 AppError helper
│   ├── contracts.js      # API-internal response schemas
│   └── prisma.js         # PrismaClient singleton + Neon driver adapter
├── prisma/
│   ├── schema.prisma
│   ├── seed.mjs
│   └── migrations/       # baseline migration, not yet applied
└── prisma.config.mjs     # Prisma 7 CLI config (Migrate connection)
```

Planned layering for later phases: **route handlers** (HTTP concerns) → **services** (policy, transactions, authorization) → **repositories/data access** (scoped Prisma queries). Business logic must live in services, never be duplicated across routes. Phase 03 does not create fake service or middleware layers that assume a signed-in user.

## Configuration and lifecycle

- `lib/env.js` parses `NODE_ENV`, `BLUTASK_ENV`, `TRUSTED_WEB_ORIGINS`, `DATABASE_URL`, and `DIRECT_URL` with Zod, applies safe defaults, and fails fast on malformed values without echoing them. `hasDatabase` and `trustedWebOrigins` are derived helpers.
- Next.js loads `.env.local`/`.env.development.local` for the runtime. The Prisma CLI does **not** auto-load `.env` in Prisma 7, so `prisma.config.mjs` loads `.env`/`.env.local` when present and points Migrate at `DIRECT_URL`.
- `lib/prisma.js` builds `PrismaClient` with the `PrismaNeon` adapter using the pooled `DATABASE_URL`. It reuses the client across hot reloads and returns `null` when no database is configured so liveness still works.

## Request handling

- **Success envelope:** `jsonOk(data)` returns `{"data": ...}` with `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`. Liveness intentionally keeps the established `{status, service}` contract.
- **Request identity:** `requestIdOf` accepts a safe `x-request-id` or generates a UUID; `withErrorHandler` attaches it to every response.
- **Errors:** `AppError` carries `status`, `code`, optional `details`, and an `expose` flag. `errorResponse` maps `AppError` → stable JSON, Zod errors → `422 VALIDATION_FAILED` with issue details, and unknown errors → opaque `500 INTERNAL`. Non-exposed 500 messages never reach clients. `X-Request-Id` is always returned for correlation.
- **Validation:** `parseOrThrow(schema, data)` centralizes Zod validation and converts failures into `422` responses with bounded, non-echoing details.
- **Logging:** `logger` writes single-line JSON with recursive redaction of secret-like keys (`password`, `token`, `secret`, `authorization`, `cookie`, `database_url`, `direct_url`, `connection`, `api_key`). It never logs request bodies or credentials.

## Health and readiness

| Endpoint | Behavior |
|---|---|
| `GET /api/v1/health` | Always 200 when the process is up; returns `{"status":"ok","service":"blutask-api"}`. Deliberately database-independent. |
| `GET /api/v1/ready` | 200 `{"data":{"status":"ok","checks":{"database":"ok"}}}` after `SELECT 1`, or 503 `{"data":{"status":"degraded","checks":{"database":"unavailable"}}}` when unconfigured or failing. No credentials or host details are exposed. |

## Version and runtime

All API routes are under `/api/v1`. Handlers export `runtime = 'nodejs'` and `dynamic = 'force-dynamic'`. The API package targets Node.js 24.x and runs on Vercel; the frontend remains a Cloudflare static asset and calls the API directly (no backend on Cloudflare).

## Environment separation

- `DATABASE_URL` = pooled Neon URL for the application runtime only.
- `DIRECT_URL` = direct Neon URL for Prisma Migrate only, referenced by `prisma.config.mjs` and never passed to the Vercel runtime.
- `BLUTASK_ENV` (`development`/`test`/`preview`/`production`) and `TRUSTED_WEB_ORIGINS` are reserved for Phase 04+ origin and cookie behavior; no credentials are shared across environments.

No authentication, authorization middleware, business services, or CRUD modules were added. See the [security review](BLUTASK_PHASE_03_SECURITY_REVIEW.md) for controls and residual risks.
