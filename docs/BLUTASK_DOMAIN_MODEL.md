# BLUTASK conceptual database domain

**Conceptual only: no Prisma schema or migrations.** The [decision register](BLUTASK_PHASE_01_DECISIONS.md) approves a tenant-aware model with one provisioned organization at launch and no public multi-tenant signup. Identity credentials are global; employee records, memberships, roles, sessions, preferences and operational records are tenant-scoped. Deployment environments must never share records/credentials. D12 retention durations, D13 exact hosted domains/preview topology, and D14 definitive scale/SLO commitments are deferred.

```mermaid
erDiagram
  ORGANIZATION ||--o{ EMPLOYEE : employs
  USER ||--o{ EMPLOYEE : identifies
  ORGANIZATION ||--o{ TEAM : contains
  TEAM ||--o{ TEAM_MEMBER : enrolls
  EMPLOYEE ||--o{ TEAM_MEMBER : joins
  EMPLOYEE ||--o{ TEAM : leads
  ORGANIZATION ||--o{ PROJECT : contains
  TEAM o|--o{ PROJECT : contextualizes
  EMPLOYEE ||--o{ PROJECT : owns
  EMPLOYEE ||--o{ PROJECT : stewards
  PROJECT ||--o{ PROJECT_MEMBER : grants
  EMPLOYEE ||--o{ PROJECT_MEMBER : participates
  PROJECT ||--o{ MILESTONE : schedules
  PROJECT ||--o{ TASK : contains
  EMPLOYEE ||--o{ TASK : creates
  EMPLOYEE o|--o{ TASK : assigned
  TASK ||--o{ SUBTASK : decomposes
  EMPLOYEE o|--o{ SUBTASK : assigned
  TASK ||--o{ CHECKLIST_ITEM : tracks
  PROJECT ||--o{ LABEL : defines
  TASK ||--o{ TASK_LABEL : classified
  LABEL ||--o{ TASK_LABEL : applied
  TASK ||--o{ COMMENT : discusses
  EMPLOYEE ||--o{ COMMENT : writes
  COMMENT ||--o{ COMMENT_MENTION : includes
  EMPLOYEE ||--o{ COMMENT_MENTION : mentioned
  TASK ||--o{ ATTACHMENT : future
  EMPLOYEE ||--o{ ATTACHMENT : uploads
  ORGANIZATION ||--o{ ACTIVITY_LOG : records
  ORGANIZATION ||--o{ AUDIT_LOG : records
  ORGANIZATION ||--o{ OUTBOX_EVENT : queues
  OUTBOX_EVENT ||--o{ NOTIFICATION : generates
  EMPLOYEE ||--o{ NOTIFICATION : receives
  EMPLOYEE ||--o| NOTIFICATION_PREFERENCE : configures
  EMPLOYEE ||--o| DISPLAY_PREFERENCE : configures
  EMPLOYEE ||--o{ SESSION : authenticates
  EMPLOYEE ||--o{ INVITATION : activates
  USER ||--o{ RESET_TOKEN : recovers
```

Cardinality above is lifetime cardinality (empty before provisioning, history can persist). All tenant-bound children carry `org_id`, either directly constrained to Organization or through composite parent FKs; scoped IDs below are opaque. Core tables and references:

| Entity | Fields and ownership / constraints |
|---|---|
| Organization | Tenant root; globally unique canonical slug; name, validated IANA timezone, provisioning/active/suspended state. Tenant record managed by operator/bootstrap and approved ADMIN settings; no UI tenant purge. |
| User | Globally unique canonical verified-email identity, credential hash and credential version; a pending email identity may have no password yet. Do not merge accounts or treat aliases as equivalent without verification. |
| Employee | Unique `(org_id,user_id)`; display name, optional job title, role and INVITED/ACTIVE/INACTIVE. Tenant identity for references; record retained when inactive. Prevent losing final active ADMIN by transaction around organization/role changes. |
| Team, TeamMember | Team has name, description, lead employee, archive metadata, version and active-name uniqueness per tenant. Unique team/employee grant; replacement lead must have same-tenant membership and active MANAGER role. |
| Project, ProjectMember | Project may refer to one same-tenant team; required accountable owner and appointed steward scoped to org; steward must hold contributor grant. Independent archive timestamp/status/start/due/version. Grant unique per project/employee, contributor or VIEWER—not both. Team membership never substitutes for it. Represent D06's explicit MEMBER task-creation permission on the project contributor grant, default disabled; only ADMIN or authorized steward may grant/revoke. A VIEWER grant cannot carry it, and membership revocation removes it. Keep ownership independent of stewardship and project grants. |
| Milestone | Project-owned title/date and version; date only; no orphan or cross-project references. |
| Task, Label, TaskLabel | Task belongs to project and immutable creator Employee; optional assignee Employee with live contributor check on assignments/open work; prior terminal assignment may reference a retained inactive employee. Open work without a replacement has no assignee and appears explicitly in the unassigned queue without changing lifecycle status. Record actor and prior ownership in history. Fields include title, plain-text description, priority/state, version, date-only deadlines in the organization timezone, completion instant and archive fields. A granted MEMBER creates only unassigned tasks; assigned-task field permissions are a backend allowlist, not an ownership grant. Label names unique within project; TaskLabel key unique on task/label, must share project. |
| Subtask, ChecklistItem | One level; tenant/project/parent constrained, optional assignee for subtask only, per-parent ordered active positions and required flag; checklist has text/completed flag. Enforce archive, required completion and closure rules transactionally; order updates lock or version-check siblings. Checklist progress is unweighted and CANCELLED never counts as completed child work. |
| Comment, CommentMention | Task-scoped author, text/created/edited/tombstone status; unique comment/mentioned employee; mention visibility checked during mutation. Moderation reason in restricted audit, not shared text. |
| Attachment (deferred) | Future conceptual task/uploader relation only: private object identifier, detected type, size, hash, malware scan and quarantine state; authorize downloads. No upload controls or implementation for the initial release (D10). |
| ActivityLog, AuditLog | Shared sanitized resource activity vs separate restricted security audit. Tenant, actor or system marker, timestamp UTC, action, typed subject, safe changed-field summaries, correlation ID. Do not store credential material/content; preserve stable pseudonymous attribution where required. Preserve status transition history with prior/new status, actor/time and required reason. |
| OutboxEvent, Notification | Event stores minimal tenant-scoped identifiers, type, idempotency key and retry/dead-letter state. Recipient employee + event unique for inbox dedupe; read timestamp and typed destination, no foreign tenant route. Resolve fields/authorization at retrieval; retain minimal events while child inbox records reference them. |
| NotificationPreference, DisplayPreference | Optional one record of each type per employee; allowlisted categories/settings with defaults, not per-device. |
| Session | Employee scoped; high-entropy token digest unique, issued/idle/absolute/revoked timestamps, credential version check. Invalidated by status/role changes in tenant or global credential rotation. |
| Invitation, ResetToken | Single-use, expiring invitation token digests with purpose/cooldown/consumption and rotation on reissue. Invitation belongs to Employee, with distinct new-identity password establishment and existing-identity membership acceptance. Reset-token requirements are conceptual and deferred to Phase 04 (D03), as are the MFA factor and recovery design. Delivery is transactional email (D15); avoid plaintext tokens in observable events. |

## Integrity, access paths and retention

- Enforce unique memberships/labels and compound FK consistency for tenant, project and nested parent. Restrict deletion of referenced actors/resources; do not cascade audit history. Some invariants (eligible active grant, assigned status, steward replacement, final admin, hierarchy completion) require scoped write transactions, concurrency checks and tests; plan deferred checks where necessary for lead/steward creation. Project removal and employee deactivation must revoke affected grants (and active tenant sessions for deactivation) and reassign/unassign open work in one transaction. Preserve affected work and historical attribution, and never automatically restore grants on reactivation. Query authorization before pagination, counts or exports; final report metrics and exports are deferred to Phase 10 (D11). Optional RLS is defense-in-depth after proving safe pooling behavior.
- Proposed indexes: normalized email/slug; tenant employee status/role/name; team/project grants indexed both directions; scoped project team/status/owner/steward; `(org,project,status,due_date,id)` and `(org,assignee,status,due_date,id)` for tasks, `(org,task,position,id)` children, `(org,task,created_at,id)` comments; `(org,recipient,read_at,created_at,id)` inbox; session digest, employee and expiration; event delivery state and next attempt; audit tenant/time and resource. Evaluate scoped text search with PostgreSQL text/trigram support against plans and representative load; don't index email for global search.
- Teams/projects/tasks use archive/restore; memberships revoke active access without erasing history. Employee records deactivate, comments tombstone. Permanent purge is operator-only, separate from user-facing archive/restore, and subject to approved retention rules. D12 defers all exact durations; review lifecycle, legal holds, restricted audit access and purge requirements before Phase 03 schema implementation and again before production (Phase 16). Review backup expiration and reapplication of eligible purges/revocations on restored data before service use.
