# BLUTASK

![BLUTASK — Teams, Projects, Tasks](apps/web/public/blutask-logo.png)

**Category:** Enterprise Team Collaboration, Project Management and Task Management Platform.

BLUTASK is a centralized enterprise workspace designed to help organizations manage employees, teams, projects and tasks through a unified, secure and intuitive platform. It provides organization-wide visibility, structured project execution, role-based access control, task ownership, collaboration, progress tracking and operational reporting. BLUTASK aims to simplify how teams plan, assign, execute, monitor and complete their work. The platform will provide administrators, managers and employees with role-specific workspaces and relevant operational insights.

## Planned capabilities

1. Employee and organization management
2. Team creation and membership management
3. Project planning and collaboration
4. Task assignment and workflow management
5. Subtasks and checklists
6. Comments and team discussions
7. Notifications and activity updates
8. Role-based dashboards
9. Reports and analytics
10. Calendar and scheduling
11. Global search
12. Personal settings and preferences

## Architecture and stack

| Layer | Stack and target |
|---|---|
| Workspace | JavaScript/JSX only, pnpm workspaces, Node.js 24 |
| Frontend | React, Vite, Tailwind CSS, React Router and Lucide; TanStack Query and Axios reserved for API integration. Cloudflare Workers Static Assets via Cloudflare Vite plugin. |
| API | Next.js App Router, Node.js REST routes on Vercel; Zod contracts from `packages/shared`. |
| Database | Planned Neon PostgreSQL and Prisma, server-side only. Not installed or configured in Phase 00. |
| Verification | ESLint, Vitest, React Testing Library, Playwright HTTP integration and Chromium E2E; local checks and GitHub Actions workflow. |

The browser loads the SPA from Cloudflare and will call the Vercel API over HTTPS. Only the backend will connect to Neon for runtime queries. See the [master architecture](docs/BLUTASK_MASTER_ARCHITECTURE.md) and [deployment architecture](docs/BLUTASK_DEPLOYMENT_ARCHITECTURE.md).

## Local setup

Use Node.js 24.15+ within 24.x (`.nvmrc` records the tested version) and Corepack. On systems without Corepack, install it separately. Use `corepack pnpm` consistently, especially in WSL where a Windows pnpm executable may also be on `PATH`.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

- Frontend: <http://localhost:5173>
- API liveness: <http://localhost:3100/api/v1/health>
- No `.env` file is required for Phase 00. The app-specific `.env.example` files document future configuration. Never put secrets in `VITE_*` variables.

```sh
corepack pnpm verify                              # lint, unit/component tests, both builds
corepack pnpm exec playwright install chromium      # use --with-deps on Linux if needed
corepack pnpm test:browser                          # HTTP integration and Chromium E2E after build
corepack pnpm audit --audit-level high
```

Playwright uses port `43000` for Next.js and `44173` for Cloudflare/Vite preview. Stop a conflicting process or adjust the test config before running; it does not reuse existing servers.

## Project documentation

- [Implementation roadmap](docs/BLUTASK_IMPLEMENTATION_ROADMAP.md)
- [Draft permission matrix](docs/BLUTASK_PERMISSION_MATRIX.md)
- [Phase 00 verification and versions](docs/BLUTASK_INITIALIZATION_REPORT.md)

**Current scope:** Fresh scaffold only. There is no authentication, database connection, migration, live credential, GitHub remote, or deployment. The health response proves API liveness only, not database readiness.
