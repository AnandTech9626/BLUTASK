# BLUTASK Phase 01 repository audit

**Result: PARTIAL — planning baseline complete; product decisions pending.** No Phase 02 or implementation is approved. Phase 00 was examined in place at `C:\Users\Anand\blutask` (`/mnt/c/Users/Anand/blutask`). Findings distinguish observed local facts from prior Phase 00 build evidence and provider behavior not verified here.

| Area | Implemented or verified locally | Configured, missing or at risk |
|---|---|---|
| Workspace | Root workspace and lockfile; pnpm 10.34.9 on Node 24.22.3; `apps/*` and `packages/*`; strict workspace peers/engines. No repository JS-to-TS migration, `.ts`/`.tsx`, `tsconfig` or Prisma schema found. | Git is initialized but no remote or committed baseline was present. `apps/api/AGENTS.md` existed before this phase; it says `next dev` generated it. No existing file was changed. |
| Browser/UI | Installed manifests declare React 19, Vite 8 and Tailwind 4; Vite actually registers React, Tailwind and Cloudflare plugins. Router and image are used in the scaffold. Logo is a 2172×724 PNG, byte-identical to the user-supplied source. | Axios/TanStack Query are dependencies, not wired clients. No auth/screens/business data. Logo is about 1.38 MB before optimization. Current CSP is same-origin and must be deliberately extended when the API client exists. |
| API/shared | Next.js 16 App Router, Node 24 target, JavaScript entry files; `@blutask/shared` workspace package is transpiled by Next and uses Zod. Direct handler invocation verified runtime export, dynamic route behavior declaration, uncached minimal JSON contract and status. | Existing liveness only—not readiness or database availability. No sessions, REST business routes, authorization, origin/CSRF handlers, persistence or migrations exist. |
| Cloudflare | Asset-only Worker configuration and generated local Vite artifact show SPA fallback, correct production Worker name, no Worker `main`, disabled default and preview public hostnames, headers and logo present. Phase 00 recorded a separate preview artifact build and local deep-link/cache checks. | Neither hosted route nor TLS/provider preview verified. Disabled default URLs require approved route/domain. Verify real fallback/cache/security headers and target selection before release. |
| Vercel | App config parses with Next.js framework and `git.deploymentEnabled: false`; package targets Node 24, route exports `nodejs`. Phase 00 Next production build and HTTP test are prior local evidence only. | Project Root Directory, workspace visibility, Node/pnpm support, protection and preflight behavior require non-production provider proof. Config file is not proof of deployment or Git control on provider. |
| Neon/Prisma | Empty backend connection placeholders; no ORM/driver/schema installed. Frontend env template exposes only public API URL placeholder. Sample secret overrides and generated artifacts match ignore rules. | Prove stable Prisma workflow that honors strict JavaScript, pooled/direct setup, SSL, roles and environment checks in Phase 03 after approval. Prisma CLI peer/tooling complexity is a risk, not a demonstrated incompatibility. |
| Tests/CI | Vitest Node and jsdom projects, React Testing Library tests, Playwright split API and Chromium projects with local built servers; CI workflow applies frozen lockfile, audit, checks and Chromium but no deploy. Phase 00 archived report records successful checks. | No suite/build rerun to keep phase read-only outside documentation. GitHub workflow, hosted browser behavior, module-level contracts, RBAC and abuse controls lack live evidence. |
| Existing documents | Reviewed Phase 00 README and architecture, permission, deployment, roadmap and initialization plan/evidence. | The proposed Phase 01 RBAC makes stewardship explicit and independent of team leadership, clarifies viewer precedence and limits tasks by workflow; approve Phase 01 policies before reconciling historical docs in a later authorized phase. |

**Architecture conclusion:** No confirmed conflict in the local scaffold. The provider/default-host cookie limitation is architectural, not an optional config tweak: browser fetch goes directly to Vercel, and paired same-site HTTPS domains plus credentialed CORS/CSRF and cross-browser tests are required for hosted auth. No domain or cloud resources are assumed. Primary risks are pinned Vercel toolchain/monorepo compatibility, strict JavaScript Prisma support, preview access/CORS, recovery plan verification and unapproved product policies.

## Exact command ledger

Repository working directory `/mnt/c/Users/Anand/blutask`. File reads/writes/edits used harness tools, not shell commands. The command batches below were used; the Node assertion checked the existing local artifact without generating a build.

```sh
cd /mnt/c/Users/Anand/blutask && git status --short --untracked-files=all && git remote -v && rg --files --hidden -g '!.git/**' -g '!pnpm-lock.yaml' && file apps/web/public/blutask-logo.png && sha256sum apps/web/public/blutask-logo.png /mnt/c/Users/Anand/AppData/Local/Temp/rex-clipboard-301.png && git check-ignore apps/api/.env.local apps/web/.env.production apps/web/dist/wrangler.json && node -v && corepack pnpm --version

cd /mnt/c/Users/Anand/blutask && git ls-files --cached --others --exclude-standard -z | xargs -0 -r sha256sum | sha256sum && rg -n 'node|packageManager|workspace:|react|vite|next|wrangler|zod|prisma|env|playwright|vitest' package.json pnpm-workspace.yaml .npmrc apps/{web,api}/package.json packages/shared/package.json apps/{web,api}/.env.example apps/web/{vite.config.js,vitest.config.js,src/main.jsx,public/_headers} apps/api/{next.config.mjs,app/api/v1/health/route.js} packages/shared/index.js vitest.config.js playwright.config.js .github/workflows/checks.yml && rg --files --hidden -g '!.git/**' -g '*.ts' -g '*.tsx' -g 'tsconfig*.json' -g '*.prisma' || test "$?" = 1

cd /mnt/c/Users/Anand/blutask && node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { GET, runtime, dynamic } from './apps/api/app/api/v1/health/route.js';
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const vercel = json('apps/api/vercel.json');
assert.equal(vercel.framework, 'nextjs');
assert.equal(vercel.git.deploymentEnabled, false);
const built = json('apps/web/dist/wrangler.json');
assert.equal(built.name, 'blutask-web');
assert.equal(built.assets.not_found_handling, 'single-page-application');
assert.equal(built.workers_dev, false);
assert.equal(built.preview_urls, false);
assert.equal(built.main, undefined);
assert(existsSync('apps/web/dist/_headers'));
assert(existsSync('apps/web/dist/blutask-logo.png'));
assert.equal(runtime, 'nodejs');
assert.equal(dynamic, 'force-dynamic');
const response = GET();
assert.equal(response.status, 200);
assert.equal(response.headers.get('cache-control'), 'no-store');
assert.deepEqual(await response.json(), { status: 'ok', service: 'blutask-api' });
console.log('Read-only assertions passed: Vercel intent, existing Cloudflare artifact, Node health handler.');
JS

cd /mnt/c/Users/Anand/blutask && python3 - <<'PY'
from pathlib import Path
from re import findall, split
for path in sorted(Path('docs').glob('BLUTASK_*.md')):
    width = 0
    for line_no, line in enumerate(path.read_text().splitlines(), 1):
        if line.startswith('|'):
            count = len(split(r'(?<!\\)\|', line)) - 2
            if width and count != width:
                print(f'{path}:{line_no} expected {width} columns, found {count}')
            width = width or count
        else:
            width = 0
PY

cd /mnt/c/Users/Anand/blutask && python3 - <<'PY'
from hashlib import sha256
from pathlib import Path
from re import findall, split
from subprocess import check_output
names = 'PHASE_01_AUDIT PRODUCT_REQUIREMENTS RBAC_PERMISSION_MATRIX BUSINESS_WORKFLOWS DOMAIN_MODEL API_CONTRACTS SECURITY_REQUIREMENTS NON_FUNCTIONAL_REQUIREMENTS DEPLOYMENT_REQUIREMENTS PHASE_01_DECISIONS'.split()
new = {f'docs/BLUTASK_{name}.md' for name in names}
files = check_output(['git','ls-files','--cached','--others','--exclude-standard','-z']).decode().strip('\0').split('\0')
assert new <= set(files)
previous = [name for name in files if name not in new]
manifest = ''.join(f'{sha256(Path(name).read_bytes()).hexdigest()}  {name}\n' for name in previous)
assert sha256(manifest.encode()).hexdigest() == 'c0aff77692c3b0f8e39769158a81034fc20eb95d4781dc86c6ea360d3b305633'
for name in sorted(new):
    path = Path(name)
    text = path.read_text()
    assert text.count('```') % 2 == 0, name
    for target in findall(r'\]\((BLUTASK_[^ )]+\.md)\)', text):
        assert (path.parent / target).is_file(), (name, target)
    width = None
    for n, line in enumerate(text.splitlines(), 1):
        if not line.startswith('|'):
            width = None
            continue
        count = len(split(r'(?<!\\)\|', line)) - 2
        assert width is None or count == width, (name, n, count, width)
        width = count
read = lambda name: Path(f'docs/BLUTASK_{name}.md').read_text()
assert len(findall(r'(?m)^## [A-M] ·', read('PRODUCT_REQUIREMENTS'))) == 13
assert len(findall(r'(?m)^\| [1-8]\. ', read('BUSINESS_WORKFLOWS'))) == 8
workflow = read('BUSINESS_WORKFLOWS')
diagram = set(findall(r'(?m)^  ([A-Z_]+) --> ([A-Z_]+)$', workflow))
matrix = {(start, target) for sources, target in findall(r'(?m)^\| ([A-Z_, ]+) \| ([A-Z_]+) \|', workflow) for start in sources.split(', ')}
assert diagram == matrix, (diagram - matrix, matrix - diagram)
assert '```mermaid\nflowchart LR' in read('DEPLOYMENT_REQUIREMENTS')
assert '```mermaid\nerDiagram' in read('DOMAIN_MODEL')
assert len(findall(r'(?m)^\| D\d\d \|', read('PHASE_01_DECISIONS'))) == 15
endpoints = len(findall(r'(?m)^\| (?:GET|POST|PATCH|PUT|DELETE) `', read('API_CONTRACTS')))
print(f'{len(new)} docs, {len(previous)} pre-existing files byte-for-byte unchanged, 13 modules, 8 workflows, {len(matrix)} task transitions, {endpoints} proposed endpoints, 15 decision entries.')
PY
```

The last check passed: 10 Phase 01 documents, 42 pre-existing non-ignored files byte-for-byte unchanged, 13 modules, eight workflows, 13 valid task transitions, 75 proposed endpoints and 15 decision entries. Validation checked Markdown links/table widths and Mermaid task edge parity; it did not render diagrams or run the application test suite. No dependencies were installed, and no database, Git remote, or cloud resources were accessed or changed.
