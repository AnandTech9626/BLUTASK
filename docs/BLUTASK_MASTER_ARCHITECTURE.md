# BLUTASK master architecture

**Phase 00 baseline.** The scaffold establishes boundaries, not business or security implementations.

```text
Browser ── HTTPS ── Cloudflare Worker Static Assets (React SPA)
    └───── HTTPS /api/v1 ────── Vercel (Next.js App Router, Node.js)
                                      └── TLS / pooled role ── Neon PostgreSQL
Approved migration runner ─────────────── TLS / direct migration role ──┘
```

| Boundary | Responsibility |
|---|---|
| `apps/web` | Accessible responsive SPA; routes, common components and query state. No credentials or database access. Route guards only improve UX. |
| `apps/api` | REST transport, session authentication, CSRF, validation, authorization, services, audit and persistence. Next route handlers stay thin; domain modules and database repositories are introduced later. |
| `packages/shared` | Browser-safe JavaScript exports: product constants and Zod wire contracts. Never import server secrets, persistence, policy enforcement, or runtime environment values. |
| Neon | Relational integrity, transactions and tenant-scoped queries. No browser driver, connection string, cookie signing material, or migration authority in web assets. |

## Requirements baseline

BLUTASK helps organizations oversee employees, teams, projects and assigned work. Phase 01 refines user journeys, reporting/export needs, accessibility and legal/retention requirements before implementation. The organization is the tenant; one identity may join more than one organization. The server selects the organization from the request and checks active membership for that tenant on every protected operation. Cross-tenant access is denied regardless of role. No global support access is proposed by default.

Plan for `users`, `organizations`, `organization_memberships`, `teams`, `team_memberships`, `projects`, `project_memberships`, `tasks`, `subtasks`, `checklist_items`, `comments`, `notifications`, `preferences`, `sessions` and `audit_events`. This is not a schema. Phase 03 defines FK actions, tenant-scoped composite keys/FKs where practical, lifecycle/soft-delete rules, unique membership and email invariants, and access-pattern indexes (membership lookup, organization/project/status, assignee and due date). Check tenancy in repository queries, not after broad fetches. Use transactions for membership changes, assignment, workflow updates and their audit/outbox events. Make sensitive writes concurrency-safe; evaluate RLS as a separate defense-in-depth decision, including safe behavior with pooling.

## Interface and UI

Version under `/api/v1`; validate input (including filters, limits and IDs), publish only intended fields, prefer cursor pagination for large lists and return stable error codes plus a correlation ID, never stack traces or secrets. `GET /api/v1/health` is uncached and deliberately independent of Neon; add separately controlled readiness in a later phase. Use role-relevant navigation, navy shell, white cards, slate canvas, blue/teal accents, visible keyboard focus, semantic controls and WCAG 2.2 AA as the design target. Phase 02 establishes reusable panels, form controls and navigation; current page is only a branded scaffold.

## Security and reliability plan

- Use an opaque high-entropy session identifier in an API-host-only HTTP-only cookie; store only its hash server-side. Set idle and absolute expiry; rotate at login, revoke at logout and invalidate on password reset, account disable or sensitive membership changes. Use Argon2id passwords with parameters calibrated on Vercel's runtime; rate-limit attempts by account and network and avoid account enumeration. See the [deployment document](BLUTASK_DEPLOYMENT_ARCHITECTURE.md) for cookie, origin and CSRF specifics.
- Enforce default-deny authorization from the [permission matrix](BLUTASK_PERMISSION_MATRIX.md) at the server/service boundary, including secondary outputs: search, aggregates, exports, notifications and calendar. Derive tenant, actor and effective rights from authorized state, not submitted roles.
- Use input bounds, generic client-facing errors and structured logs without cookies, credentials or sensitive bodies. Use centralized rate limiting across Vercel instances; define proxy trust before using forwarded IPs. Make audit records append-only to ordinary runtime roles, redact payloads, and specify access, retention and review.
- Add monitoring for liveness, error rate and latency, dependency review and performance budgets. Define SLO, RPO and RTO before production; verify them with load tests and restore drills. Prevent non-production credentials from having any access to production Neon.

## JavaScript and database version gate

Application, config and tests are JavaScript/JSX; no TypeScript sources or `tsconfig` are needed. Next.js may print its internal TypeScript check stage during a JS-only build. Prisma is deliberately deferred: Phase 03 must verify a supported stable version and generated-client approach consumable from JavaScript, without checked-in TypeScript or a TypeScript application build. Registry metadata showed matching Prisma 7.10.1 CLI/client/Neon adapter candidates, but Prisma 7 CLI advertises a TypeScript peer; they are not selected or installed by this scaffold. Prove compatibility in isolation before adding a schema; if a supported Prisma setup cannot meet the JavaScript constraint, surface that decision explicitly instead of silently changing the stack.
