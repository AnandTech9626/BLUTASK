# BLUTASK Phase 00 initialization report

**Status: PASS — local initialization only.** Created a fresh workspace at `C:\Users\Anand\blutask` (`/mnt/c/Users/Anand/blutask` in WSL). No former project files were read or restored. The supplied `rex-clipboard-301.png` was copied byte-for-byte as the logo; the supplied architecture image was used as a reference. Git was initialized on `main`; no remote, push or provider connection was configured.

## Layout

```text
blutask/
├── .github/workflows/checks.yml       # verification only
├── apps/
│   ├── web/                           # JS/JSX SPA, logo, Tailwind, Workers config
│   └── api/                           # Next.js Node REST API, Vercel config
├── packages/shared/                   # JS exports, Zod health contract
├── docs/                              # architecture, roadmap, permission matrix, report
├── scripts/verify.mjs                 # local/CI lint, test and build
├── tests/e2e/                        # HTTP integration and Chromium E2E
└── README.md, pnpm-workspace.yaml, pnpm-lock.yaml and root tooling configs
```

## Direct versions

| Area | Versions |
|---|---|
| Toolchain | Node.js 24.22.3 tested; pnpm 10.34.9 |
| Web | React/React DOM 19.3.1, React Router DOM 7.18.7, Vite 8.4.0, Vite React plugin 6.3.0, Tailwind and Tailwind Vite plugin 4.3.5, TanStack Query 5.108.4, Axios 1.21.1, Lucide React 1.84.0 |
| Cloudflare | Cloudflare Vite plugin 1.70.2, Wrangler 4.168.0, compatibility date 2026-11-29 |
| API/shared | Next.js 16.4.6, React/React DOM 19.3.1, Zod 4.6.7 |
| Checks | ESLint 10.16.0, ESLint JS config 10.0.1, React Hooks ESLint plugin 7.1.1, globals 17.14.0, Vitest 5.1.2, Testing Library React 16.3.3 / DOM 10.4.2 / jest-dom 8.0.0, jsdom 31.0.1, Playwright 1.65.1 |
| Database | Neon PostgreSQL and Prisma planned, not installed/provisioned. Prisma compatibility and version selection remain a Phase 03 gate. |

Exact versions are in the manifests; the root lockfile pins transitive versions. Versions were checked against registry engine and peer ranges, installed with strict checks, and built under Node 24. Cloudflare and Prisma reference pages were accessible; Vercel and Neon documentation hostnames did not resolve in this WSL session. Vercel and Neon settings remain subject to provider-side verification before any rollout.

## Verification commands and results

| Command / check | Result |
|---|---|
| `git init -b main` and `git check-ignore` | PASS; local Git only; secret overrides and generated output ignored |
| `corepack pnpm install` and `corepack pnpm install --frozen-lockfile` | PASS; pnpm allowed workerd's postinstall, kept esbuild's lifecycle script blocked, and reported transitive `node-domexception` deprecation. Builds/tests passed with that policy. |
| `corepack pnpm verify` | PASS; ESLint zero warnings, Vitest 3 tests passed, both Cloudflare/Vite and Next.js production builds passed |
| `CLOUDFLARE_ENV=preview corepack pnpm --filter @blutask/web build` | PASS; generated config targeted `blutask-web-preview`; rebuilt default afterward |
| `corepack pnpm exec playwright install chromium` and `corepack pnpm test:browser` | PASS; 1 real Next.js HTTP integration test, 1 Chromium E2E test against local Cloudflare/Vite preview (logo, SPA deep-link reload, CSP, immutable hashed asset cache) |
| `corepack pnpm dev` and loopback `curl` checks | PASS; frontend on 5173 and API on 3100. API port 3000 was already occupied on the laptop and the other process was left untouched. |
| `corepack pnpm audit --audit-level high` | Registry reported no known vulnerabilities at the time of the check. |

## Cloud and database readiness

- **Cloudflare:** Asset-only Worker definitions for separate production and preview names; SPA fallback; local production artifact verified. No Workers Sites, Worker backend or default public account URL enabled.
- **Vercel:** Next.js framework config; automatic Git deployments disabled in the repo config; API package targets Node.js 24.x and `/api/v1/health` uses the Node.js runtime. Vercel build settings have not been exercised on the provider.
- **Neon:** Only empty, backend-only connection placeholders and planned isolation/role boundaries. No database driver/client, generated schema or migration and no Neon connection or resource access. Health is liveness only.

## Prerequisites for a later deployment

Approve subsequent phases; select a domain and paired HTTPS preview/production origins; link a GitHub repository and configure branch protection; provision scoped Cloudflare/Vercel projects and separate Neon environments; verify Prisma JavaScript compatibility; implement and test tenant authorization, sessions, CORS and CSRF; set scoped secrets and complete hosted browser, backup/restore and rollback checks. No release is authorized by this report.
