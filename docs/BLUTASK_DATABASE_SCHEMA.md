# BLUTASK database schema — Phase 03

Conceptual design from Phase 01 is now a validated Prisma data model in [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma). The schema has **not been applied** to any database: Prisma validation and an offline migration diff passed, but no valid Neon credentials were available during this phase. See the [Phase 03 report](BLUTASK_PHASE_03_REPORT.md) and [database setup](BLUTASK_DATABASE_SETUP.md).

## Modeling approach

Tenant awareness is modeled as an `Organization` root plus an `orgId` column on every tenant-bound row. Parent-hierarchy references use composite `(orgId, parentId)` foreign keys, and Phase 03.4 extends the same pattern to `Invitation.member`, `Team.lead`, and `Notification.recipient` via `OrganizationMember @@unique([orgId, id])`. Remaining member references (owner/steward, creator/assignee, author, mention member, optional actors/team link) are single-column foreign keys verified by `lib/tenant.js` and tests. Row-level security remains future defense-in-depth, deferred until the Neon pooled-driver behavior is proven. Historical attribution survives soft-removal.

Deletion strategy is archive/soft-remove, never cascading deletion of business or audit records. `onDelete: Cascade` appears only on two join rows (`TaskLabel`, `CommentMention`); every business and audit table uses `Restrict` or `SetNull`.

## Entity inventory

19 models, consolidated from the approved requirements:

| Model | Responsibility and key decisions |
|---|---|
| `Organization` | Tenant root: unique `slug`, display name, IANA `timezone`, status string. One provisioned organization at launch (D01). |
| `User` | Global identity: unique normalized `email`, nullable `passwordHash`, `credentialVersion`. Password/MFA details remain deferred (D03); the column is present for Phase 04. |
| `OrganizationMember` | Tenant-scoped identity: `orgId` + `userId` unique, org role, `INVITED/ACTIVE/INACTIVE` status, display name, version, lifecycle timestamps. Soft-deactivated, never deleted. |
| `Invitation` | Single-use, expiring token **digest** (`tokenHash` unique), purpose, `consumedAt`, `revokedAt`. Reissue creates a new row. |
| `Team` / `TeamMember` | Team has unique per-org name, a required `leadId`, archive timestamp and version. Membership is a row with `removedAt`; removal preserves history and never touches project grants (D05). |
| `Project` | Optional `teamId` link, required `ownerId` and `stewardId` (separate concepts, D04), lifecycle status, date-only start/due, archive/completion timestamps, version. |
| `ProjectMember` | Unique project/member grant, `CONTRIBUTOR` or `VIEWER`, plus `canCreateTasks` default false (D06). `removedAt` revokes access without deleting history. |
| `Label` | Project-scoped name (unique per project), `retiredAt`, version. |
| `ProjectMilestone` | Project-scoped date-only milestone, `retiredAt`. |
| `Task` | Project + immutable `creatorId`, nullable `assigneeId` (null = explicit unassigned queue, not a seventh status), priority, six-state status, date-only deadlines, version, `completedAt`/`cancelledAt`/`archivedAt`. |
| `TaskLabel` | Join table between tasks and labels, `@@id([taskId, labelId])`. |
| `TaskStatusHistory` | Append-only per-transition record: `fromStatus`, `toStatus`, `actorId`, reason, instant (D09 preserves history). |
| `Subtask` / `ChecklistItem` | One level under a task; ordered `position`, `required` flag, status for subtasks and `completed` toggle for items; archive/retire fields. |
| `Comment` / `CommentMention` | Task-scoped author and text, `editedAt`, `tombstonedAt` (no text deletion); mentions are unique per comment/member. |
| `Notification` | Recipient-scoped inbox row with category, summary, safe destination, `readAt`, and nullable `eventKey` for idempotency. |
| `AuditEvent` | Append-only redacted audit: type, optional actor, polymorphic subject, request id, `Json` metadata; no credential or body content. |

## Enums

`OrgRole` (`ADMIN`, `MANAGER`, `MEMBER`), `MembershipStatus` (`INVITED`, `ACTIVE`, `INACTIVE`), `ProjectAccess` (`CONTRIBUTOR`, `VIEWER`), `ProjectStatus` (`PLANNED`, `ACTIVE`, `ON_HOLD`, `COMPLETED`), `TaskStatus` (`TODO`, `IN_PROGRESS`, `IN_REVIEW`, `BLOCKED`, `DONE`, `CANCELLED`), `TaskPriority` (`LOW`, `NORMAL`, `HIGH`, `URGENT`), `InvitationPurpose` (`ADMIN_BOOTSTRAP`, `EMPLOYEE_INVITE`).

## Relationships

```mermaid
erDiagram
  ORGANIZATION ||--o{ ORGANIZATION_MEMBER : employs
  USER ||--o{ ORGANIZATION_MEMBER : identifies
  ORGANIZATION ||--o{ INVITATION : issues
  ORGANIZATION ||--o{ TEAM : contains
  ORGANIZATION_MEMBER ||--o{ TEAM : leads
  ORGANIZATION_MEMBER ||--o{ TEAM_MEMBER : joins
  TEAM ||--o{ TEAM_MEMBER : enrolls
  ORGANIZATION ||--o{ PROJECT : contains
  TEAM o|--o{ PROJECT : links
  ORGANIZATION_MEMBER ||--o{ PROJECT : owns
  ORGANIZATION_MEMBER ||--o{ PROJECT : stewards
  PROJECT ||--o{ PROJECT_MEMBER : grants
  ORGANIZATION_MEMBER ||--o{ PROJECT_MEMBER : participates
  PROJECT ||--o{ LABEL : defines
  PROJECT ||--o{ PROJECT_MILESTONE : schedules
  PROJECT ||--o{ TASK : contains
  ORGANIZATION_MEMBER ||--o{ TASK : creates
  ORGANIZATION_MEMBER o|--o{ TASK : assigned
  TASK ||--o{ TASK_LABEL : classified
  LABEL ||--o{ TASK_LABEL : applied
  TASK ||--o{ TASK_STATUS_HISTORY : records
  TASK ||--o{ SUBTASK : decomposes
  TASK ||--o{ CHECKLIST_ITEM : tracks
  TASK ||--o{ COMMENT : discusses
  COMMENT ||--o{ COMMENT_MENTION : includes
  ORGANIZATION ||--o{ NOTIFICATION : emits
  ORGANIZATION_MEMBER ||--o{ NOTIFICATION : receives
  ORGANIZATION ||--o{ AUDIT_EVENT : records
```

## Constraints and indexes

Unique constraints enforce membership uniqueness and identity invariants:

- `Organization.slug`, `User.email`, `Invitation.tokenHash`
- `OrganizationMember @@unique([orgId, userId])` and `@@unique([orgId, id])`
- `Team @@unique([orgId, name])`
- `TeamMember @@unique([teamId, memberId])`
- `ProjectMember @@unique([projectId, memberId])`
- `Label @@unique([projectId, name])`
- `CommentMention @@unique([commentId, memberId])`
- `Notification @@unique([orgId, recipientId, eventKey])` (nullable key allows multiple non-deduplicated rows)

Indexes target the approved access patterns: member lookup by org/status/role, team/project grants in both directions, project status/team/owner/steward, task `(orgId, projectId, status, dueDate, id)` and `(orgId, assigneeId, status, dueDate, id)`, child ordering `(taskId, position, id)`, comments `(taskId, createdAt, id)`, inbox `(orgId, recipientId, readAt, createdAt, id)`, and audit `(orgId, createdAt)`.

## Time and soft-delete semantics

- Instants (`createdAt`, `updatedAt`, lifecycle timestamps) are `TIMESTAMPTZ(6)` and stored in UTC.
- Deadline/start/milestone values are PostgreSQL `DATE` (`@db.Date`) with `YYYY-MM-DD` values evaluated in the organization timezone; no time component.
- Teams/projects/tasks use archive fields; memberships, comments, labels and milestones use removal/tombstone fields; employees are deactivated. `onDelete: Restrict` protects referenced records, and join-table cascades are the only cascades.
- The last active `ADMIN` invariant, eligible-assignee checks, and completion/replacement transaction rules are enforced at the service layer (Phase 04+), not by schema constraints. The schema records the fields and unique keys needed to support them.

## Migration

`apps/api/prisma/migrations/20251201000000_init/migration.sql` (571 lines, 19 tables) was generated offline with `prisma migrate diff --from-empty --to-schema` and committed with `migration_lock.toml` (`provider = "postgresql"`). It was regenerated in this phase and compared byte-for-byte with the committed copy to prove consistency. It has not been applied to a database.
