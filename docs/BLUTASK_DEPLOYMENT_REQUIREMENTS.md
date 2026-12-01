# BLUTASK Phase 01 deployment requirements

No deployment in this phase. Preserve approved providers; any incompatibility requires evidence and explicit approval before changing architecture. No owned domain or provider account/project is assumed. D13/D14 govern domains, environments and recovery targets.

```mermaid
flowchart LR
  Employee[Employee browser]
  CF[Cloudflare Workers Static Assets - React SPA]
  API[Vercel - Next.js Node 24 REST API]
  DB[(Neon PostgreSQL)]
  Runner[Approved migration runner]
  Delivery[Approved transactional email delivery]
  CI[GitHub checks and gated release]
  Employee -->|HTTPS load app| CF
  Employee -->|HTTPS credentialed REST| API
  API -->|TLS pooled least privilege| DB
  Runner -->|TLS direct migrator role| DB
  API -->|Scoped delivery| Delivery
  CI -. approved artifact .-> CF
  CI -. approved artifact .-> API
```

The browser fetches the SPA from Cloudflare, then directly calls Vercel. The asset Worker is not a reverse proxy, business backend, or source of authentication decisions.

| Environment | App and API | Data and identity |
|---|---|---|
| Development | `http://localhost:5173`, `http://localhost:3100` with consistent host spelling; optional local HTTPS | Isolated Neon dev with future synthetic data only and distinct secret scopes. No production access. |
| Preview | Example `https://app-preview.example.com` and `https://api-preview.example.com`; one restricted paired deployment first | Non-production Neon project/database/role; no production-derived data, separate cookie host/scoped secrets. Fork PRs run unprivileged checks only. |
| Production | Example `https://app.example.com` and `https://api.example.com`; purchase/verify domain first | Separate Neon project and database roles. Controlled deployment and migration credentials; no preview/dev entitlement. |

## Provider and release controls

1. **Cloudflare:** Use Cloudflare Vite plugin and Wrangler Workers Static Assets only. Select explicit production or preview build (`CLOUDFLARE_ENV=preview`); confirm generated target/asset-only configuration, SPA deep-link fallback and headers. Restrict cache to immutable versioned assets; refresh HTML safely; set precise CSP `connect-src` when API goes live. Maintain previous deployment IDs. Configure DNS/TLS and validate HTTPS redirects/deep links/caching on real hosts. Current disabled `workers_dev`/`preview_urls` settings require an approved route/domain before hosted traffic.
2. **Vercel:** Next.js framework, runtime Node.js 24.x for REST routes; select `apps/api` as root with workspace sources and lockfile reachable. Prove the pinned pnpm/Corepack toolchain, monorepo import, route runtime and preview-protection preflight on real provider before rollout. No Git auto-deploy in current config. Ensure liveness, controlled readiness, runtime log redaction and release observability; keep last known-good deploy ID for rollback. Break-glass procedures require recorded authorization.
3. **Neon/Prisma:** Prove a supported stable Prisma CLI/client/driver path compatible with strictly JS source and build before selecting versions. Use approved pooled TLS runtime connection and separate direct TLS migration connection from protected runner only. Approve reviewed SQL after rehearsal on non-production; run serialized migrations outside app builds, use expand/contract changes, validated backups and restore drills. Least privilege with separate Neon projects/access; reject unexpected environment/endpoint before connection, not just validate an env label. No automatic destructive rollback or shared production credentials. Record plan-supported recovery window, point-in-time restore limits and RPO/RTO drill outcomes.
4. **Environment variables:** Public build-time `VITE_API_BASE_URL` only on web; backend `BLUTASK_ENV`, exact `TRUSTED_WEB_ORIGINS`, private pooled `DATABASE_URL`; publish `DIRECT_URL` only to protected migration runner. Future session, limiter, email, and telemetry settings scoped per target; keep secrets in provider secret stores/approved runner, never source/build artifacts. Cloud and API identities, allowed origins, analytics and logs must not cross environments. No real values in docs/examples.
5. **HTTPS, CORS, and cookies:** Configure paired same-site custom origins and explicitly credentialed cross-origin API, exact origins, host-only Secure HttpOnly SameSite=Lax production cookie and server-side CSRF. See [security requirements](BLUTASK_SECURITY_REQUIREMENTS.md) for browser/preflight and cross-provider release gates. Do not assume provider default hostnames support authentication. Protected preview must still allow necessary preflight without allowing unauthorized calls.
6. **CI/CD:** Keep existing checks non-deploying until authorized; require frozen install, audit/lint/build/unit/contract/integration/browser and security checks; pin tools/actions and protect main. Release an identified commit/artifact with controlled preview jobs and approval for production. Build cleanly, validate artifact target, rehearse compatible migration and API/web order, then smoke-test staged release. No live secrets on pull requests.
7. **Rollback and monitoring:** Keep immutable known-good Worker and Vercel IDs; roll back only to schema-compatible versions. Use tested restore to separate destination and a controlled cutover for database incidents rather than auto-down-migrating. Monitor availability/latency/errors, CSP/CORS failures without sensitive payload, Neon saturation, queue lag, backup jobs, provider events and build/deploy status with on-call owner. Maintain change record and release/incident runbooks.

Dependencies before rollout: domain and DNS control; approved provider plans, projects, secret scopes, previews and restricted runners; verified Prisma compatibility, restore evidence and cross-browser auth gates; release/rollback review. See [NFR targets](BLUTASK_NON_FUNCTIONAL_REQUIREMENTS.md); deployment goals are not measured claims.
