# BLUTASK REST API contracts

Planning only; aligned with the approved Phase 01 decision register. Phase 03 implements only liveness and readiness endpoints; the business catalogue below remains unimplemented. All paths have prefix `/api/v1`; `O` expands to `/orgs/{orgId}`, `P` to `O/projects/{projectId}`, `T` to `P/tasks/{taskId}`, and `S` to `T/subtasks/{subtaskId}`. Every path ID is an opaque string and must match its bound resource chain. Organization-scoped requests require a session bound to `{orgId}`, unless a route below is an auth bootstrap. `A` = ADMIN; `L` = MANAGER leading that team; `W` = MANAGER stewarding that project; `C` = contributor on that project; `AS` = assigned contributor on the specified work item; `GC` = active MEMBER contributor with an explicit project task-creation grant (D06); `R` = can read resource including non-admin VIEWER grants; `ME` = authenticated caller only; `ORG` = active employee in bound tenant. See [RBAC](BLUTASK_RBAC_PERMISSION_MATRIX.md) and [workflows](BLUTASK_BUSINESS_WORKFLOWS.md).

## Wire conventions

- Success JSON `{"data": ...}`; create 201 with `Location`, reads/actions 200. `Ack={ok:true}`; exceptions: 204 preflight, existing Phase 00 liveness contract, and CSV export. No partial bulk success. Private responses `Cache-Control: no-store`.
- List response `{"data":[...],"page":{"nextCursor":"... or null","hasMore":false}}`. `page` query = opaque signed/scope-bound `cursor?` + integer `limit?` (default 25, max 100, except noted); stable sorting with ID tie-breaker. Recheck authorization on each page; reject cursor misuse and unbounded arrays/ranges. `list<X>` means page envelope. `—` means no body/query or no pagination in that column. `?` means optional, `|null` explicit clear. PATCH accepts a nonempty subset of allowed fields; reject unknown/privileged keys. `v` = integer `expectedVersion`, required where shown; mismatch = 409 `STALE_VERSION`.
- Errors `{"error":{"code":"VALIDATION_FAILED","message":"Check the highlighted fields.","requestId":"opaque","details":[{"path":["dueDate"],"code":"DATE_ORDER","message":"Use a date on or after the start date."}]}}`. `details` optional, bounded and never echoes input/secrets. 400 malformed JSON/cursor, 401 absent/expired credentials, 403 known operation forbidden or bad origin/CSRF, 404 missing/out-of-scope IDs, 405 wrong method, 409 state/duplicate/version conflict, 413 oversized payload, 415 media type, 422 field/domain validation, 429 throttling with `Retry-After`, 500 generic, 503 temporary dependency failure. These apply across the catalogue; the last column adds endpoint-specific errors. Server-origin/request IDs are not auth proofs. Cross-tenant reads remain indistinguishable from missing records.
- Shared scalars: UTC RFC3339 instants, `date` = valid `YYYY-MM-DD` in org calendar; role/status/enums in requirements; trimmed titles/names 1–160 characters, description/comment max 8,000, search 2–120, reasons 1–500, max 20 mentions/labels per mutation; tune bounds before implementation. `scope` queries validate IDs/role rather than trusting frontend. Auth credentials/tokens are write-only and omitted from response/logs. Use exact currency-free counts/percentages; no staff score.

## Response projections and reusable request shapes

- `Session={orgId,employeeId,role,idleExpiresAt,absoluteExpiresAt}`; `Csrf={token,expiresAt}`; `EmployeePublic={id,name,jobTitle?}`, `EmployeeAdmin=EmployeePublic+{email,role,status,teamIds,projectIds,version}` (association IDs bounded; admin filters and resource-specific paginated member lists provide complete association lookup). `MeProfile=EmployeePublic+{email,role,status,version}`.
- `Team={id,name,description,leadId,archivedAt,version}`; `Project={id,title,description,ownerId,stewardId,teamId,status,startDate,dueDate,progress,archivedAt,version}`; `TeamGrant={employeeId}`, `ProjectGrant={employeeId,access,canCreateTasks}`; list projections may include basic employee fields. `Milestone={id,title,date,version}`.
- `Task={id,projectId,title,description,creatorId,assigneeId,priority,status,startDate,dueDate,labelIds,progress,completedAt,archivedAt,version}`; `Subtask={id,taskId,title,assigneeId,status,required,position,archivedAt,version}`; `Item={id,taskId,text,required,completed,position,version}`; `Label={id,name,version}`. Nullables for optional dates/assignment/archive/complete; viewer DTOs keep only shared fields, excluding admin/audit details. `Activity={id,type,summary,at}`.
- `Comment={id,taskId,authorId,text|null,mentionIds,createdAt,editedAt|null,tombstoned,version}`; `Notice={id,category,summary,destination|null,createdAt,readAt|null}` with authorized internal destination or no destination; `Dashboard={taskCounts,projectCounts,teamSummaries,overdueCount,upcomingCount,recentActivity}` with role-specific bounded summaries. `Report={from,to,timezone,asOf,metric,totals,rows}` (provisional shape; metrics and export rules deferred per D11); with scoped/suppressed breakdowns; `CalendarEntry={type,date,resourceId,title,destination}`, `SearchHit={type,id,label,snippet,destination}`.
- `Prefs={theme,locale,displayTimezone,version}`; `NotifPrefs={categories:{[approvedCategory]:boolean},version}`; `OrgSettings={name,timezone,version}`; `Impact={leadTeamIds,stewardProjectIds,ownedProjectIds,openTaskCount,openSubtaskCount,employeeVersion}` (bounded IDs, overflow through scoped queries); `AuditEntry={type,at,actorId|null,subjectId,requestId}` (redacted). Shared `range={from:date,to:date}` inclusive (calendar max 42 days; reports max 366); `Assign={assigneeId:id|null,v}`; `Move={status,reason?,v}`.

## Authentication

| Method/path | Purpose and required permission | Request | Response | Page | Specific errors |
|---|---|---|---|---|---|
| GET `/auth/csrf` | Obtain pre-auth or session-bound token; no protected data | — | `Csrf` plus bound pre-auth cookie if needed | — | 429 |
| POST `/auth/login` | Public with pre-auth CSRF, active employee of selected org | `{orgSlug,email,password}` | `Session` + API session cookie | — | 401 generic; 429 |
| GET `/auth/session` | ME, resolve current tenant session | — | `Session` | — | 401 revoked/expired |
| POST `/auth/logout` | ME, revoke current session and expire cookie | `{}` | `Ack` | — | 401 already invalid (client clears local UI) |
| POST `/auth/invitations/accept` | Public + pre-auth CSRF; valid invitation verifies enrollment | `{token,newPassword}` for new identity OR `{token,currentPassword}` for existing identity | `Ack`, then sign in | — | 422 invalid/expired/reused; 401 bad proof; 429 |
| POST `/auth/password/reset-request` | Public + pre-auth CSRF, generic response | `{orgSlug,email}` | `Ack` regardless of matching eligibility | — | 429 without account disclosure |
| POST `/auth/password/reset` | Public + pre-auth CSRF, verified reset token | `{token,newPassword}` | `Ack`; invalidate all identity sessions | — | 422 invalid/expired token or bad password; 429 |
| POST `/auth/password/change` | ME, verify current password, revoke all identity sessions | `{currentPassword,newPassword}` | `Ack` and expire current cookie | — | 401 failed proof; 422 policy; 429 |

## Employees

| Method/path | Purpose and permission | Request | Response | Page | Specific errors |
|---|---|---|---|---|---|
| GET `O/employees` | ORG directory; A administrative projection | query `q?,role?,status?,teamId?,projectId?,page`; non-A only `q,page` | `list<EmployeePublic>` or `list<EmployeeAdmin>` by role | page | 403 private filter; 404 hidden filter ID |
| POST `O/employees` | A enroll and queue invite | `{email,name,jobTitle?,role}` | `EmployeeAdmin` | — | 409 existing membership; 422 invalid role |
| GET `O/employees/{id}` | A administrative detail | — | `EmployeeAdmin` | — | 404 hidden/inaccessible |
| PATCH `O/employees/{id}` | A profile/role administration | `{name?,jobTitle?,role?,v}` | `EmployeeAdmin` | — | 409 last admin, stale version, invalid incumbent role |
| POST `O/employees/{id}/invite` | A rotate pending invite / re-invite inactive user | `{v}` | `Ack` | — | 409 active account/version; 429 invite cooldown |
| GET `O/employees/{id}/deactivation-impact` | A plan replacements | — | `Impact` | — | 409 already inactive; 404 unavailable |
| POST `O/employees/{id}/deactivate` | Another A, atomically revoke grants and tenant sessions | `{v,replacements:[{kind,resourceId,employeeId}],workAssigneeId?,reason}` (`workAssigneeId` is ID or null); optional blanket replacement must be eligible for every affected item, else clear | `EmployeeAdmin` | — | 409 last/self admin, stale state, missing replacements; 422 invalid replacement |

## Teams and projects

| Method/path | Purpose and permission | Request | Response | Page | Specific errors |
|---|---|---|---|---|---|
| GET `O/teams` | ORG; only admin or own team rows | query `q?,archived?,page` | `list<Team>` | page | 422 filter |
| POST `O/teams` | A chooses lead; MANAGER becomes lead | `{name,description?,leadId?}` | `Team` | — | 409 active name; 422 ineligible lead |
| GET `O/teams/{id}` | A or own team member | — | `Team` | — | 404 not visible |
| PATCH `O/teams/{id}` | A/L update details or archive/restore | `{name?,description?,archived?:boolean,v}` | `Team` | — | 409 restore/name/version conflict |
| PUT `O/teams/{id}/lead` | A replaces lead | `{employeeId,v}` | `Team` | — | 409 archived; 422 ineligible lead |
| GET `O/teams/{id}/members` | A or team member | query `page` | `list<TeamGrant>` | page | 404 not visible |
| PUT `O/teams/{id}/members/{employeeId}` | A/L add grant | `{v}` (team version) | `TeamGrant` | — | 409 archived/stale; 422 inactive |
| POST `O/teams/{id}/members/{employeeId}/remove` | A/L remove ordinary grant | `{v}` (team version) | `Ack` | — | 409 current lead/archived/stale |
| GET `O/projects` | ORG; only R rows | query `q?,teamId?,status?,archived?,page` | `list<Project>` | page | 404 unauthorized team filter |
| POST `O/projects` | A or MANAGER (self as owner/steward; optional led team) | `{title,description?,ownerId?,stewardId?,teamId?,startDate?,dueDate?}` | `Project` | — | 422 dates, ineligible roles or archived team |
| GET `P` | R project details and derived progress | — | `Project` | — | 404 not visible |
| PATCH `P` | A/W change metadata, lifecycle, archive/restore | `{title?,description?,status?,startDate?,dueDate?,archived?,v}` (dates nullable) | `Project` | — | 409 open work on completion or stale; 422 dates |
| PUT `P/owner` | A transfer accountability | `{employeeId,v}` | `Project` | — | 409 archived/stale; 422 ineligible |
| PUT `P/steward` | A replace steward, candidate must be eligible contributor; no implicit grant | `{employeeId,v}` | `Project` | — | 409 archived/stale; 422 viewer/ineligible |
| GET `P/members` | A/W list grants; other readers have no administrative roster | query `page` | `list<ProjectGrant>` | page | 403 known project but insufficient scope |
| PUT `P/members/{employeeId}` | A/W upsert grant; contributor→VIEWER requires same open-work remediation as removal. `canCreateTasks` only for CONTRIBUTOR, never VIEWER | `{access,canCreateTasks?,reassignTo?,v}` (nullable replacement ID; project version) | `ProjectGrant` | — | 409 incumbent/stale; 422 inactive/invalid replacement or grant on VIEWER |
| POST `P/members/{employeeId}/remove` | A/W revoke participation, clear or replace open work | `{reassignTo?,v}` (nullable replacement ID) | `Ack` | — | 409 incumbent/stale; 422 ineligible assignee |
| GET `P/milestones` | R | query `range?,page` | `list<Milestone>` | page | 422 invalid range |
| POST `P/milestones` | A/W | `{title,date}` | `Milestone` | — | 409 archived project; 422 invalid date |
| PATCH `P/milestones/{id}` | A/W change or retire milestone | `{title?,date?,retire?:true,v}` | `Milestone` or `Ack` if retired | — | 404 wrong parent; 409 archived/stale |

## Tasks, subtasks, checklists and comments

| Method/path | Purpose and permission | Request | Response | Page | Specific errors |
|---|---|---|---|---|---|
| GET `P/tasks` | R, scoped task list | query `q?,status?,assigneeId?:id or unassigned,priority?,labelId?,dueFrom?,dueTo?,archived?,page` | `list<Task>` | page | 422 filter/range; 404 hidden filter ID |
| POST `P/tasks` | A/W create TODO; GC creates an unassigned TODO only (D06) | A/W: `{title,description?,priority?,assigneeId?,startDate?,dueDate?,labelIds?}`; GC: `{title,description?,priority?,startDate?,dueDate?,labelIds?}` without assignee | `Task` | — | 409 closed/archived project; 422 ineligible assignee/dates; 403 GC assignment or missing grant |
| GET `T` | R task detail | — | `Task` | — | 404 inaccessible/mismatched parent |
| PATCH `T` | A/W metadata or archive/restore; an assigned MEMBER may update only the Phase 07 allowlist. Assignment and status use action routes | `{title?,description?,priority?,startDate?,dueDate?,labelIds?,archived?,v}` (dates nullable; MEMBER allowlist specified in Phase 07) | `Task` | — | 409 nonterminal archive/stale; 422 wrong label/date; 403 forbidden field |
| PUT `T/assignee` | A/W change open assignment | `Assign` | `Task` | — | 409 terminal/stale; 422 invalid contributor |
| POST `T/transitions` | A/W or AS where matrix permits | `Move` | `Task` | — | 409 invalid edge/closed project/incomplete children/stale; 422 missing reason |
| GET `T/activity` | R shared sanitized task activity | query `page` | `list<Activity>` | page | 404 mismatched parent |
| GET `P/labels` | R | query `page` | `list<Label>` | page | 404 inaccessible project |
| POST `P/labels` | A/W | `{name}` | `Label` | — | 409 duplicate or archived project |
| PATCH `P/labels/{id}` | A/W rename or retire label and remove associations | `{name?,retire?:true,v}` | `Label` or `Ack` if retired | — | 409 duplicate/stale; 404 wrong project |
| GET `T/subtasks` | R | query `page` | `list<Subtask>` | page | 404 hidden parent |
| POST `T/subtasks` | A/W append new TODO child | `{title,assigneeId?,required?,v}` (parent version) | `Subtask` | — | 409 closed parent/stale; 422 ineligible assignee |
| PATCH `S` | A/W edit title/required or archive/restore | `{title?,required?,archived?,v}` | `Subtask` | — | 409 parent closed, required archive, stale |
| PUT `S/assignee` | A/W change open child assignment | `Assign` | `Subtask` | — | 409 terminal/stale; 422 invalid contributor |
| POST `S/transitions` | A/W or AS where matrix permits | `Move` | `Subtask` | — | 409 invalid edge/closed parent/stale; 422 missing reason |
| PUT `T/subtasks/order` | A/W reorder active full set | `{ids:[id],v}` (parent collection version) | `{orderedIds,version}` | — | 409 collection changed; 422 duplicate/invalid set |
| GET `T/checklist` | R | query `page` | `list<Item>` | page | 404 hidden parent |
| POST `T/checklist` | A/W append item | `{text,required?,v}` (parent version) | `Item` | — | 409 parent closed/stale |
| PATCH `T/checklist/{id}` | A/W manage item; AS of parent can only set completed | `{text?,required?,completed?,retire?:true,v}` | `Item` or `Ack` if retired | — | 409 closed parent, active required retirement, stale; 403 fields |
| PUT `T/checklist/order` | A/W reorder active set | `{ids:[id],v}` (parent collection version) | `{orderedIds,version}` | — | 409 collection changed; 422 invalid set |
| GET `T/comments` | R comments with tombstones | query `page` | `list<Comment>` | page | 404 hidden parent |
| POST `T/comments` | A/W/C post as own identity | `{text,mentionIds?}` | `Comment` | — | 409 archived parent; 422 ineligible mentions |
| PATCH `T/comments/{id}` | Own author with current post permission, or A/W only to moderate others | `{text?,mentionIds?,tombstone?:true,reason?,v}`; moderation only tombstones with reason | `Comment` | — | 403 not author/moderator; 409 stale/tombstoned; 422 invalid mention/reason |

Subtask/checklist active sibling sets must fit within proposed cap of 100 each; publishing requires consistent lock/version semantics across sibling mutations. Closed task child/assignment behavior follows workflows. No file endpoints or interactive hard-delete endpoints.

## Notifications, dashboard, reports, calendar, search and settings

| Method/path | Purpose and permission | Request | Response | Page | Specific errors |
|---|---|---|---|---|---|
| GET `O/me/notifications` | ME list own authorized/sanitized events | query `unread?,category?,page` | `list<Notice>` | page | 422 filter |
| PUT `O/me/notifications/{id}/read` | ME set own read state idempotently | `{read:boolean}` | `Notice` | — | 404 another recipient |
| GET `O/dashboard` | ORG role/project-scoped summaries | query `projectId?,teamId?` | `Dashboard` | — | 404 invisible filter |
| GET `O/reports` | Final metrics, scopes and suppression deferred to Phase 10 (D11). Visibility always follows D04/D07; ADMIN and stewarded-project scope remain the working assumption only. | query `range,page` (metric deferred) | `{data:Report,page}` with provisional report shape | page | 403 invalid scope; 422 range |
| POST `O/reports/export` | Deferred with D11; must honor existing visibility and audited quota once defined | `{range,projectId?,teamId?}` (metric deferred) | `text/csv` when specified in Phase 10 | — | 422 over row budget; 429; 503 |
| GET `O/calendar` | ORG; R row predicates | query `range,projectId?,assigneeId?,types?,page` | `list<CalendarEntry>` | page | 422 range too wide; 404 hidden filter |
| GET `O/search` | ORG; type predicates, basic employee fields only | query `q,types?,page` | `list<SearchHit>` | page | 422 short/oversized query |
| GET `O/me/profile` | ME own profile | — | `MeProfile` | — | 401 inactive/revoked |
| PATCH `O/me/profile` | ME update own display name only | `{name,v}` | `MeProfile` | — | 422 forbidden fields; 409 stale |
| GET `O/me/memberships` | ME read own team/project grants, not an admin inventory | query `kind:team or project,page` | `list<{kind,resourceId,name,access?:CONTRIBUTOR or VIEWER}>` | page | 422 invalid kind |
| GET `O/me/display-preferences` | ME | — | `Prefs` including defaults | — | 401 invalid session |
| PATCH `O/me/display-preferences` | ME | `{theme?,locale?,displayTimezone?,v}` | `Prefs` | — | 422 invalid value; 409 stale |
| GET `O/me/notification-preferences` | ME | — | `NotifPrefs` including defaults | — | 401 invalid session |
| PATCH `O/me/notification-preferences` | ME | `{categories,v}` | `NotifPrefs` | — | 422 security category/unknown key; 409 stale |
| GET `O/settings` | A private settings | — | `OrgSettings` | — | 403 insufficient role |
| PATCH `O/settings` | A change name or IANA timezone | `{name?,timezone?,v}` | `OrgSettings` | — | 422 invalid timezone; 409 stale |
| GET `O/audit` | A list authorized redacted audit entries | query `range,type?,page` | `list<AuditEntry>` | page | 403 insufficient role; 422 range |

Bootstrap is a restricted operator workflow, not public REST. Additional privileged MFA endpoints depend on D03. `GET /health` relative to API prefix remains exactly the Phase 00 contract until a deliberately versioned infrastructure change; readiness is separately controlled.
