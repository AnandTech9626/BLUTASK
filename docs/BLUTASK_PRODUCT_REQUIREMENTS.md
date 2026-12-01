# BLUTASK product requirements

BLUTASK centralizes employee, team, project and task management so organizations can plan, assign, execute, monitor and complete work with clear ownership and accountability. It is an enterprise SaaS product with simple role-specific workspaces, secure collaboration and operational visibility. Initial release serves one organization; tenant boundaries are designed now. No public signup, external guests, billing, surveillance, custom workflow builders or Gantt dependencies are proposed for the initial release. The following requirements use the [approved rules and explicit deferrals](BLUTASK_PHASE_01_DECISIONS.md) and [RBAC matrix](BLUTASK_RBAC_PERMISSION_MATRIX.md). Criteria are future test specifications, not results.

## A · Authentication

- **Purpose / users:** Secure access for invited employees and administrators; operator for initial bootstrap. **Depends on:** Identity, employee memberships, invitation/reset delivery, sessions, origin checks and abuse controls.
- **Requirements and rules:** Sign in by org slug and email/password; show active org identity. There is no public registration. A restricted, audited operator bootstrap provisions the initial ADMIN; ADMIN then controls employee invitations. New identities establish their own permanent password through a single-use, expiring invitation before full access. Existing identities prove account ownership and separately accept the organization membership without changing their password. Provide logout and current-password change. D03 records verified-email self-service reset and generic reset acknowledgments as the direction; detailed recovery is deferred to Phase 04. Enforce idle/absolute expiry and rotate at authentication. Activation requires valid invitation. Tenant deactivation blocks access and revokes that tenant’s sessions; password change/reset revokes all sessions for the identity and requires sign-in again. Invalid sessions go to sign-in without an open redirect.
- **Permissions / edge cases:** Anyone may request sign-in/reset/CSRF bootstrap, subject to validation and rate limiting. Employees control their own passwords; admins cannot set them. Expired/reused/replaced tokens, inactive organizations, inactive employees and concurrent redemption fail safely. MFA is required for ADMIN/privileged accounts before production; the exact factor and recovery design remain deferred to Phase 04 (D03).
- **Accept:** (A+) Redeem a live invitation once, establish eligibility, then sign in and log out; (A−) reused token, wrong credentials and inactive account do not issue a session; (A~) a pre-existing tenant session fails after deactivation, and all tenant sessions fail after password reset.

## B · Employee administration

- **Purpose / users:** Administrators provision and manage the directory; employees see permitted fields. **Depends on:** Organization, identity, auth, teams/projects and audit.
- **Requirements and rules:** Create pending employee with email, name, optional job title and org role; send/reissue invitation. Store status INVITED/ACTIVE/INACTIVE, filter by role, status, name and administrative team/project associations. Deactivate by transactionally revoking active sessions and grants in the organization, replacing required leadership/ownership, and reassigning open work to eligible replacements or routing it to an explicit unassigned queue. Preserve the work and historical attribution. Reactivation requires a fresh invitation and restores no old grants. Show only basic name/title to active organization users, and private administrative fields/associations to admins; employees may view their own profile and memberships.
- **Permissions / edge cases:** Only ADMIN edits lifecycle/roles; protect final active admin and require replacement for invalidated leadership/steward/ownership. No in-app email change initially. Unique normalized identity and membership; redact PII in logs.
- **Accept:** (B+) Admin can filter invited employees and see associations; (B−) member cannot read a private employee record; (B~) duplicate invite is handled without duplicate employees and concurrent deactivation cannot eliminate the last active admin.

## C · Teams

- **Purpose / users:** Organize employees and delegate management. **Depends on:** Active employees and RBAC.
- **Requirements and rules:** Create/edit team name/description, assign one active MANAGER lead, manage many members, list visible teams, archive/restore instead of deleting. Manager creator is lead; admin creation selects one. Lead must also be an active team member. Employees may join multiple teams and managers may lead multiple teams. ADMIN alone appoints a replacement lead. Archiving preserves history and makes the team read-only; linked projects keep independent access/lifecycle. No new project may link to an archived team.
- **Permissions / edge cases:** ADMIN or team lead administers within matrix; team members may read their team. Removing an incumbent lead requires replacement first; removing ordinary members does not remove direct project grants.
- **Accept:** (C+) A manager can lead two teams and edit each; (C−) an unrelated manager cannot add a member; (C~) archiving a team leaves its independent project readable and stops additions to the team.

## D · Projects

- **Purpose / users:** Plan a workstream, its ownership and visibility. **Depends on:** Employees, role grants, optional team, tasks and milestones.
- **Requirements and rules:** Create/edit title, description, accountable owner, one appointed project manager, membership, status (`PLANNED`, `ACTIVE`, `ON_HOLD`, `COMPLETED`), optional start/due dates and milestones. Owner must be active ADMIN/MANAGER; appointed project manager an active MANAGER with contributor participation. Derive progress as DONE non-archived tasks divided by non-archived non-CANCELLED tasks, or 0 for an empty denominator. Status is explicitly set; COMPLETED requires no open non-archived tasks and rejects new/open work until put back in an active lifecycle state by authorized actors. Archive/restore separately from status; no interactive hard delete.
- **Permissions / edge cases:** ADMIN appoints/replaces manager and transfers ownership. Manager creating a project becomes its initial owner and steward; can choose no team or a team they lead. Steward can grant contributor/VIEWER, but not appoint stewardship. Employees may join multiple projects. Team leadership and project ownership do not automatically grant project authority; the project steward is separately appointed. Team removal leaves independent project grants intact. Project membership removal revokes access from that membership immediately and transactionally reassigns open work to eligible replacements or places it in an explicit unassigned queue without deleting work or history. Dates must be ordered; changing target dates does not change task dates automatically.
- **Accept:** (D+) Steward adds a viewer, progresses work and archives project; (D−) viewer cannot edit a task or project; (D~) project with no tasks reports 0% and cannot be marked COMPLETED if open work exists.

## E · Tasks

- **Purpose / users:** Assign owned work and record progress for stewards, admins and contributors. **Depends on:** Projects, membership, timeline, comments and activity.
- **Requirements and rules:** Editable title, description, optional sole assignee, priority (`LOW`, `NORMAL`, `HIGH`, `URGENT`), status, optional start/due dates and project-scoped labels. Server records immutable reporter/creator and project ID. New tasks start TODO. Support an explicit unassigned work queue without changing lifecycle status. Filter by status, assignee/unassigned, priority, label, date and search text. Show comments and sanitized activity. Use explicit reassignment with notification and activity; completed/cancelled work retains historical assignees and cannot be reassigned until reopened. Archive/restore without moving across projects or interactive hard deletion.
- **Permissions / edge cases:** ADMIN/authorized steward can create, manage and assign tasks to active project contributors only (including admins only if contributors). A MEMBER's task creation defaults to disabled. Only an explicit project-scoped grant from ADMIN or the authorized steward lets an active MEMBER contributor create an unassigned task; the backend must enforce the grant and prohibit assignment, reassignment and self-claim. On an assigned task, a MEMBER may update only allowlisted fields and authorized status/checklist actions. Exact editable fields are specified in Phase 07; stale concurrent writes conflict. Archived ancestor or a completed project prevents creating/reopening work until the relevant state changes. Deadlines are date-only in the organization's configured timezone. Preserve transition history; CANCELLED is not DONE. Only ADMIN or the authorized steward may finalize or reopen tasks, and required children must be complete before DONE. See the [transition matrix](BLUTASK_BUSINESS_WORKFLOWS.md).
- **Accept:** (E+) A granted MEMBER creates an unassigned task; the steward assigns it, the assignee edits an allowed field and submits review, and the steward completes it. (E−) Default or revoked grants, non-ADMIN VIEWER creation, MEMBER assignment/self-claim, forbidden field updates and unrelated project IDs are denied. (E~) Removal without an eligible replacement puts open work in the unassigned queue without losing history; stale transitions fail safely and overdue flips at the next organization-local date.

## F · Subtasks and checklists

- **Purpose / users:** Track smaller work items under a single task. **Depends on:** Tenant/project/parent scope and task workflow.
- **Requirements and rules:** One level of subtasks with title, optional active contributor assignee, workflow status and position. Checklist entries are unassigned text and completion toggles on the parent. Both may be required. Checklist-only progress is the unweighted ratio of checked active items to all active items; use 0% for an empty set. Combined parent progress is also unweighted across active subtasks and checklist items; CANCELLED is not complete. Reorder via full authorized sibling list/version; reject duplicates or foreign IDs. Parent DONE requires all required rows complete. Before reopening a subtask or unchecking a required item on a DONE parent, reopen parent first; no structural/progress-changing child edits while parent is DONE or CANCELLED.
- **Permissions / edge cases:** ADMIN/steward creates, assigns, edits, reorders and controls required flags; authorized subtask assignee transitions it, parent assignee checks entries. Required CANCELLED subtask remains incomplete until reopened/completed or marked optional before archival.
- **Accept:** (F+) Reorder valid siblings and see progress reflect actual completions; (F−) cannot close parent with an incomplete required child; (F~) no items yields 0%, does not block parent completion, and cross-parent IDs fail.

## G · Comments and collaboration

- **Purpose / users:** Discuss work and maintain context. **Depends on:** Task visibility, participant directory, notifications and activity.
- **Requirements and rules:** Plain-text task comments with stable author, created/edited timestamps, safe structured mentions, sanitized activity timeline; own edit/tombstone or authorized moderation with reason. Never emit comment text in audit logs. Mentions only target active employees who can read the resource; removing a mention does not retract history but navigation is reauthorized.
- **Permissions / edge cases:** Contributors/stewards/admin may post; viewers read only. Tombstoned comments become neutral placeholders; no editing afterward. Mutations blocked under archived ancestors. Attachment uploads and upload controls are excluded from the initial release (D10); future uploads require private storage, malware scanning and authorization design.
- **Accept:** (G+) Contributor posts and edits with a visible edited timestamp; (G−) unauthorized edits and cross-project mentions are rejected; (G~) unsafe markup displays as inert text and deleted comment text is not returned.

## H · Notifications

- **Purpose / users:** Deliver relevant operational changes to affected employees. **Depends on:** Transactional outbox, work authorization, preferences and inbox.
- **Requirements and rules:** In-app events for assignments/reassignments, relevant task updates, comments/mentions and membership grants/changes. Show read/unread, exact recipient and safe destination; recipient only may read or mark read. Deduplicate by event and recipient, apply preferences, suppress actor echoes; invitation and account-security workflows use transactional email. Mandatory security notifications cannot be disabled; push and general work-event email are deferred (D15). On revocation suppress resource details and unauthorized navigation; a generic membership-change notice may link to the inbox only.
- **Permissions / edge cases:** Recheck recipient visibility on delivery, read and click; enforce limits on event fanout. Missed, retried and reordered events cannot restore access or duplicate inbox entries.
- **Accept:** (H+) Mention creates one inbox item with working authorized link and supports mark read; (H−) cannot change someone else’s read state; (H~) after removal a previously visible link reveals no resource.

## I · Dashboards

- **Purpose / users:** Administration and role-relevant daily work overview. **Depends on:** RBAC-filtered projects/tasks, scoped activity, calendars and metrics definitions.
- **Requirements and rules:** Admin tenant summaries, manager led-team/stewarded project work, member assigned work; viewers do not get other data via totals. Show task/project counts, eligible team summaries, overdue and upcoming assignments and recent authorized activity. Upcoming = today through seven organization-local days ahead inclusive; display scoped filters and an empty state.
- **Permissions / edge cases:** Filter before counting; only approved active work feeds overdue/upcoming, no hidden work via trend cards. Slice multi-team aggregations by distinct tasks/project IDs to avoid double counting.
- **Accept:** (I+) Correct role-scoped counts on known data; (I−) unrelated project changes do not change member totals; (I~) zero-work tenant shows useful empty states.

## J · Reports and analytics

- **Purpose / users:** ADMIN/steward operational insight, not surveillance. **Depends on:** Scoped events, tasks/projects, metrics and CSV protection.
- **Requirements and rules:** Operational reporting only: no employee surveillance or individual rankings. Candidate reporting areas include completion, project progress, overdue work and workload. Final metric definitions, small-cohort treatment and export rules are deferred to Phase 10 (D11); no specific calculation or CSV entitlement is approved here.
- **Permissions / edge cases:** Every report and export must honor organization and project visibility, including D07. A report cannot confer new access. Review empty ranges, reopen/reassignment and aggregate leakage once metrics are specified.
- **Accept:** (J+) An authorized report reflects only approved, visible operational data. (J−) Reports and exports do not reveal hidden work or rank employees; VIEWER cannot modify project data through reporting. (J~) No matching records is handled without revealing hidden counts; metric/export-specific acceptance tests are deferred to Phase 10.

## K · Calendar

- **Purpose / users:** See schedule and deadlines for authorized work. **Depends on:** Date-only model, projects/milestones and visibility filters.
- **Requirements and rules:** Month/week and Today navigation, timezone label, project/type/assignee filters; show project/task starts and due dates and project milestones, preserving authoritative organization dates. No external sync initially.
- **Permissions / edge cases:** ADMIN/steward edits milestones from project context; calendar itself is a read view, including shared entries for viewers. Empty ranges, DST and same-day start/due must not shift dates or flood duplicate entries; same-day markers may be combined in UI.
- **Accept:** (K+) Today selects organization-local current week/date; (K−) invisible project does not appear; (K~) a date stays the same across viewer timezones and month/year boundaries.

## L · Global search

- **Purpose / users:** Navigate quickly to visible tasks, projects, teams and employees. **Depends on:** Database indexes, read projections and RBAC.
- **Requirements and rules:** Search authorized rows using bounded text and optional types; display type/label, safe snippet and destination; use Ctrl/Cmd+K with an equivalent visible control and avoid stealing input focus. Initial search is database-backed; no external indexing requirement.
- **Permissions / edge cases:** Filter by tenancy and grants before ranking/counting; use basic active employee data only, no email/PII keywords; reauthorize destination. No autocomplete leakage, raw markup, hidden archived work in ordinary default results or search-wide tenant totals.
- **Accept:** (L+) Keyboard user can open, navigate and close search with restored focus; (L−) exact private project title yields no unauthorized result; (L~) after revocation a cached result neither persists across authorization contexts nor opens.

## M · Settings

- **Purpose / users:** Employees manage their profile, password and preferences; admins configure the organization. **Depends on:** Identity, tenant membership, auth and notifications.
- **Requirements and rules:** Support self-service display name and display preferences (theme/locale/display timezone); maintain password flow under auth; set work notification preferences by category. ADMIN edits org name, default timezone and approved policy settings. Org timezone changes apply prospectively to deadline/report evaluation; existing date-only fields are not rewritten; audit change and make reports show timezone. No self-service role, verified-email, tenant slug or security-policy escalation.
- **Permissions / edge cases:** Maintain defaults when preferences are absent; personal display timezone never changes authoritative deadlines. Mandatory credential/security notices cannot be disabled.
- **Accept:** (M+) Preference persists only for the caller; (M−) member cannot write org settings; (M~) timezone change is audited and preserves stored dates while recalculating current overdue in the new org timezone.
