# BLUTASK Phase 03.3 — tenant integrity review

Read-only audit of membership relationships and the organization-scoped data-access helper, updated after Phase 03.4 implemented R1–R3. Parent-hierarchy references are composite `(orgId, parentId)` foreign keys; `Invitation.member`, `Team.lead`, and `Notification.recipient` are now composite too. Remaining member references stay single-column foreign keys verified by `apps/api/lib/tenant.js`.

## 1. Membership relationship audit

Legend: **owning org** = the row's `orgId` column; **referenced org** = the organization implied by the referenced row. A relationship is **DB-enforced** only when the foreign key includes `orgId`.

| Relationship | Owning org | Referenced org | FK structure | Cross-org possible? | Composite FK feasible? | Notes |
|---|---|---|---|---|---|---|
| `OrganizationMember → Organization` | row `orgId` | organization `id` | single `orgId → organizations(id)` | No (single FK is already org-scoped) | Not needed | Direct tenant membership; correct. |
| `OrganizationMember → User` | org member | global `User` | single `userId → users(id)` | Intended | N/A | `User` is a global identity by design (D01). Legitimate exception. |
| `TeamMember → Team` | row `orgId` | team's org | composite `(orgId, teamId) → teams(orgId, id)` | **No** | Already enforced | Container integrity guaranteed. |
| `TeamMember → Member` | row `orgId` | member's org | single `memberId → organization_members(id)` | **Yes** | Not without a duplicate org column | `orgId` already participates in the team composite; service must call `requireMemberInOrg`. |
| `ProjectMember → Project` | row `orgId` | project's org | composite `(orgId, projectId) → projects(orgId, id)` | **No** | Already enforced | Container integrity guaranteed. |
| `ProjectMember → Member` | row `orgId` | member's org | single `memberId → organization_members(id)` | **Yes** | Not without a duplicate org column | Same constraint as TeamMember. |
| `Invitation → Organization` | — | — | removed in R1 | — | — | Direct org relation removed; org is now transitively enforced through the member composite. |
| `Invitation → Member` | row `orgId` | member's org | composite `(orgId, memberId) → organization_members(orgId, id)` | **No** | Implemented (R1) | Cross-organization invitations prevented at the database. |
| `Team → Lead` | row `orgId` | lead's org | composite `(orgId, leadId) → organization_members(orgId, id)` | **No** | Implemented (R2) | Team's org is transitively enforced via its required lead; lead remains NOT NULL (D04). |
| `Project → Owner` | row `orgId` | owner's org | single `ownerId` | **Yes** | Not fully | `orgId` can only composite one relation; owner and steward cannot both be composite. Service check required. |
| `Project → Steward` | row `orgId` | steward's org | single `stewardId` | **Yes** | Not fully | Same as owner. |
| `Project → Team` (optional) | row `orgId` | team's org | single `teamId` | **Yes** | **No** (optional composite = mixed nullability) | Service check; legitimate Prisma limitation. |
| `Task → Project` | row `orgId` | project's org | composite `(orgId, projectId)` | **No** | Already enforced | Parent hierarchy guarantee. |
| `Task → Creator` | row `orgId` | creator's org | single `creatorId` | **Yes** | **No** | `orgId` already used by the project composite. Service check required. |
| `Task → Assignee` (optional) | row `orgId` | assignee's org | single `assigneeId` | **Yes** | **No** (optional composite) | Nullable + `orgId` conflict. Service check required; assignee eligibility is also a project-contributor rule (D06). |
| `Subtask → Task` | row `orgId` | task's org | composite `(orgId, taskId)` | **No** | Already enforced | Parent hierarchy guarantee. |
| `Subtask → Assignee` (optional) | row `orgId` | assignee's org | single `assigneeId` | **Yes** | **No** (optional composite) | Service check required. |
| `Comment → Task` | row `orgId` | task's org | composite `(orgId, taskId)` | **No** | Already enforced | Parent hierarchy guarantee. |
| `Comment → Author` | row `orgId` | author's org | single `authorId` | **Yes** | **No** | `orgId` used by task composite. Service check required. |
| `CommentMention → Comment` | row `orgId` | comment's org | composite `(orgId, commentId)` | **No** | Already enforced | Mention belongs to the comment's org. |
| `CommentMention → Member` | row `orgId` | member's org | single `memberId` | **Yes** | **No** | `orgId` used by comment composite. Service check required. |
| `Notification → Organization` | — | — | removed in R3 | — | — | Direct org relation removed; org is now transitively enforced through the recipient composite. |
| `Notification → Recipient` | row `orgId` | recipient's org | composite `(orgId, recipientId) → organization_members(orgId, id)` | **No** | Implemented (R3) | Cross-organization recipients prevented at the database. |
| `AuditEvent → Organization` | row `orgId` | organization `id` | single `orgId` | No for org | — | Org itself correct. |
| `AuditEvent → Actor` (optional) | row `orgId` | actor's org | single `actorId` | **Yes** | **No** (optional composite) | System events may have a null actor; service check for non-null actors. |
| `TaskStatusHistory → Task` | row `orgId` | task's org | composite `(orgId, taskId)` | **No** | Already enforced | History is task-scoped. |
| `TaskStatusHistory → Actor` (optional) | row `orgId` | actor's org | single `actorId` | **Yes** | **No** (optional composite) | Service check for non-null actors. |
| `TaskLabel → Task` | row `orgId` | task's org | composite `(orgId, taskId)` | **No** | Already enforced | Task side enforced. |
| `TaskLabel → Label` | row `orgId` | label's org | single `labelId` | **Yes** | **No** | `orgId` used by task composite; label must also belong to the task's project (service check). |
| `Label → Project`, `ProjectMilestone → Project` | row `orgId` | project's org | composite `(orgId, projectId)` | **No** | Already enforced | Parent hierarchy guarantee. |

## 2. Composite-FK recommendations (R1–R3 implemented in Phase 03.4)

- **R1 — Invitation:** implemented. `member` is now `(orgId, memberId) → organization_members(orgId, id)` and the direct organization relation was removed.
- **R2 — Team lead:** implemented. `lead` is now `(orgId, leadId) → organization_members(orgId, id)` and the direct organization relation was removed. A team's lead is required, so the team's organization is transitively enforced.
- **R3 — Notification recipient:** implemented. `recipient` is now `(orgId, recipientId) → organization_members(orgId, id)` and the direct organization relation was removed.

Each relies on `OrganizationMember @@unique([orgId, id])`, added in this phase.

The remaining single-column member references (membership rows, owner/steward, creator/assignee, author, mentions, optional actors, optional team link) cannot use composite FKs without duplicating organization columns or handling Prisma's optional-composite restriction. For those, the interim control is `lib/tenant.js` usage; the long-term database-level option is a PostgreSQL validation trigger (e.g., `assert_member_same_org()`), documented as future hardening in the [verification plan](BLUTASK_PHASE_03_3_POSTGRES_VERIFICATION_PLAN.md).

## 3. Tenant helper audit (`apps/api/lib/tenant.js`)

| Requirement | Status | Evidence |
|---|---|---|
| Missing org context fails closed | Pass | `requireOrgContext` and `scopeByOrg` throw `401 UNAUTHORIZED` on missing/blank/whitespace context. |
| Trusted context cannot be replaced by client orgId | Pass by design | Helpers accept a `context` object, not the request; there is no client-input read. The contract is that Phase 04 auth middleware populates `organizationId` from the session. |
| Reads are org-scoped | Pass | `scopeByOrg` merges `orgId`; `findInOrg` uses `findFirst({ where: { id, orgId } })`, never bare `findUnique`. |
| Writes require org context | Partial | The helpers verify references, but there is no write wrapper that injects `orgId`; services must pass the verified `orgId` explicitly and run inside a transaction. |
| Multi-record writes use transactions | Partial | Helpers are transaction-compatible (`tx` argument), but they do not open transactions; services must call `prisma.$transaction`. |
| Cross-org access does not reveal records | Pass | Mismatched references throw `404 NOT_FOUND`; no distinguishing information is returned. |
| No implicit authentication/authorization | Pass | The module filters by organization only and contains no role logic. |

## 4. Integration contract for future services

1. Auth middleware (Phase 04) supplies trusted `context = { organizationId, employeeId, role }`; services never derive `organizationId` from request body/query/params.
2. Every service entry calls `const orgId = requireOrgContext(context)`.
3. Reads use `scopeByOrg(orgId, where)` or `findFirst({ where: { id, orgId } })`; bare `findUnique`/`findMany` without `orgId` is prohibited for tenant data.
4. Every write runs in `prisma.$transaction(async (tx) => { ... })`. Before creating or connecting any reference, call the matching `requireMemberInOrg`/`requireTeamInOrg`/`requireProjectInOrg`/`requireTaskInOrg` with the same `tx` and `orgId`.
5. Authorization (role and project-permission checks) is a separate layer applied on top of organization scoping; `lib/tenant.js` must never be mistaken for an authorization check.
6. Notification, comment, mention, audit, and assignment writes resolve their recipient/author/actor/member through `requireMemberInOrg` within the transaction.
7. Cross-organization references surface as `404`, indistinguishable from a missing record.

The [phase gate](BLUTASK_PHASE_03_3_PHASE_GATE.md) records these as entry requirements for Phase 04/05.
