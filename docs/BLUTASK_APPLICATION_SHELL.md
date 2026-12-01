# BLUTASK application shell — Phase 02

`App.jsx` owns the React Router tree. Workspace routes use `shell/AppShell.jsx`, the shared sidebar/header and `Outlet`. `/login` is a separate sign-in concept. `main.jsx` hosts a TanStack Query provider with no queries or mutations registered. All pages are static previews; no authentication, permissions, or business data are fetched.

## Layout and route map

| Section | Label and path | Navigation presentation |
|---|---|---|
| Workspace | Dashboard `/`, My Tasks `/my-tasks`, Tasks `/tasks`, Projects `/projects`, Teams `/teams`, Calendar `/calendar` | Base preview and all three roles |
| Workspace | Reports `/reports` | `ADMIN` and `MANAGER` configuration only |
| Manage | Notifications `/notifications`, Settings `/settings` | Base preview and all three roles |
| Manage | Employee Administration `/employees` | `ADMIN` configuration only |
| Supporting | About `/about`, sign-in concept `/login`, unmatched-path view | Not in primary navigation |

`destinations.js` is the single route/navigation catalogue. `navigationFor(identity)` accepts a future trusted identity's organization role, with no role picker, persisted role or fake identity. In this phase the app passes no identity, so it shows only base preview links. Restricted route placeholders can still be opened directly, contain no records or actions, and do not act as authorization checks. Later features must use trusted identity/permission data and independently enforce every operation in the API. This shell creates no permission grants and does not change Phase 01 decisions.

## Responsive and keyboard behavior

- **Desktop/laptop (≥1024 CSS px at default font size):** sticky sidebar with expanded and icon-only modes. Collapsed links keep their accessible names and show labels on hover or keyboard focus. Active links expose `aria-current="page"` and use a surface plus leading accent. The compact preference is local UI state and resets on reload.
- **Tablet/mobile:** header button opens a native modal drawer with a labeled close control. Background is inert while open; Escape closes and restores focus to the trigger. Following a route closes the drawer and focuses the new page heading. The drawer closes when resizing to desktop. Controls fit the narrow header with icon-only search/notification placeholders and a neutral profile trigger.
- **Workspace:** Skip to content focuses the main landmark. The header shows a breadcrumb; navigating updates the document title and moves focus to the new heading. The profile disclosure links to Settings and the sign-in concept. Search and header notifications are disabled visual controls. The Notifications route is an empty preview, not an inbox.
- **Sign-in:** Approved logo, email and password fields, and local show/hide interaction. Submit is disabled and the form has no request or credential handler. Do not enter real credentials. No credential storage, fake login, or identity switch occurs.

Cloudflare Workers Static Assets still serve SPA navigation with `single-page-application` fallback. The same-origin script restriction is explicit in `_headers`; hashed `/assets/*` continue to be immutable. See the [Phase 02 report](BLUTASK_PHASE_02_REPORT.md) for screenshots and local build/browser evidence.
