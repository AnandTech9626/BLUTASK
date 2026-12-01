# BLUTASK business workflows

These workflows reflect the [RBAC matrix](BLUTASK_RBAC_PERMISSION_MATRIX.md) and [approved rules and explicit deferrals](BLUTASK_PHASE_01_DECISIONS.md). Deferred details are not approved implementation requirements. Each mutation rechecks server-side permissions at write time. Audit rows for sensitive transitions and outbox records for side effects commit with the mutation; delivery failures do not undo committed work. Codes below are conceptual event names.

```mermaid
flowchart TD
  A[Operator provisions organization] --> B[Bootstrap ADMIN accepts invitation]
  B --> C[ADMIN provisions employees]
  C --> D[Create team and appoint lead]
  C --> E[Create project and appoint owner and steward]
  D -. Optional team association .-> E
  E --> F[Grant contributor or VIEWER access]
  F --> G[Create task; ADMIN or steward assigns]
  F -. Optional MEMBER grant .-> Q[Granted MEMBER creates unassigned task]
  Q --> G
  G --> H[Add subtasks and checklist]
  H --> I[Contributors update progress]
  F --> J[Post comment]
  J --> K[Outbox delivers notification]
  K --> L[Recheck access on navigation]
  I --> M[Steward completes task]
  M --> N[Dashboard and scoped reporting]
  C --> O[ADMIN deactivates employee]
  O --> P[Revoke tenant sessions and remediate work and grants]
```

| Workflow | Actors, preconditions and permission | Steps and success | Failure and recovery | Audit events |
|---|---|---|---|---|
| 1. Org and provisioning | Authorized operator; approved organization identity and verified bootstrap email; then active ADMIN | Restricted operator bootstrap creates org, pending admin and invitation as one action. Activate via a single-use, expiring invitation; new identities set their own permanent password, while existing identities prove ownership and separately accept membership. No public registration. ADMIN creates pending employees, assigns org roles and sends invitations via transactional email; employees activate individually. Until first admin activates, org is not open for normal usage. | Duplicate slug/identity membership conflicts are resolved without duplicates; token issues need rotated invitations; failed bootstrap delivery is retried without exposing credentials. No admin exists until first acceptance; operator follows recovery procedure. | `ORG_PROVISIONED`, `EMPLOYEE_INVITED`, `INVITE_REISSUED`, `EMPLOYEE_ACTIVATED` |
| 2. Team | ADMIN or MANAGER; eligible active lead; only ADMIN changes incumbent lead | Create team with named lead (manager creator self), insert lead membership, add other active employees. ADMIN may later atomically switch lead and ensure replacement membership. | Duplicates are idempotent or conflict by version; inactive candidates and non-admin leadership transfers denied. Cannot remove lead without replacement. | `TEAM_CREATED`, `TEAM_MEMBER_CHANGED`, `TEAM_LEAD_CHANGED` |
| 3. Project | ADMIN or MANAGER; active owner/steward; optional authorized team link | Create project with initial owner, steward and steward contributor row; set dates/status; grant contributor or VIEWER to active employees; review effective permissions. Later transfers are ADMIN-only. | Reject inconsistent dates, cross-tenant IDs, inactive/archived team or a VIEWER steward; deny grants from unrelated actors. | `PROJECT_CREATED`, `PROJECT_OWNER_CHANGED`, `PROJECT_STEWARD_CHANGED`, `PROJECT_GRANT_CHANGED` |
| 4. Task | ADMIN/authorized steward or active MEMBER contributor with an explicit project grant; writable project | ADMIN/steward can grant or revoke MEMBER creation; default disabled. A granted MEMBER creates an unassigned TODO only. ADMIN/steward assigns to an eligible contributor and records the event; the assignee updates permitted fields, statuses and checklist items. ADMIN or authorized steward verifies requirements and closes. | Reject absent/revoked grant, VIEWER creation, MEMBER assignment/reassignment/self-claim, ineligible assignee, forbidden fields, stale version, invalid transition or incomplete required children. | `TASK_CREATION_GRANT_CHANGED`, `TASK_CREATED`, `TASK_ASSIGNEE_CHANGED`, `TASK_TRANSITIONED` |
| 5. Child progress | Active parent task; ADMIN/steward manages structure; authorized assignees progress work | Add ordered subtasks/checklist and required flags; contributors update entries and subtask status; read progress; steward completes parent only when required rows done. | Reject nested/cross-parent IDs, incomplete required item at close and concurrent completion/reorder; transaction locks/validates current children. | `SUBTASK_CHANGED`, `CHECKLIST_CHANGED`, `TASK_TRANSITIONED` |
| 6. Comment to navigation | Contributor/admin/steward with task visibility; mentioned employees can read task | Validate text and mentions, commit comment plus event; worker checks recipients/preferences and inserts idempotent notification; recipient marks read and follows safe internal route. Recheck visibility on retrieval and navigation. | Retry delivery with backoff and dedupe; revoked access yields redacted/no destination and inaccessible resource response. | `COMMENT_POSTED`, `COMMENT_EDITED`, `COMMENT_MODERATED`, operational `NOTIFICATION_DELIVERY_FAILED` |
| 7. Progress to report | Dashboard for active employees; reporting must honor existing visibility (D07) | Derive visible progress and role summaries without employee surveillance or individual ranking. Phase 10 defines report metrics, eligible exports and the detailed workflow (D11). | Deny out-of-scope data even via counts or exports; handle empty results without leaking hidden work. | Decide export auditing details in Phase 10; do not put report row content in audit logs. |
| 8. Deactivation | Another ADMIN; eligible replacements; not final admin | Preview affected lead/steward/owner roles and open work. Atomically replace required leadership/ownership references, reassign open work to supplied eligible replacements or route it to the explicit unassigned queue, mark employee INACTIVE and revoke active tenant grants/sessions. Preserve tasks and historical attribution. Reactivation requires a fresh invite and grants no old access. | Reject missing required leadership/ownership replacement, last active ADMIN, stale version or a supplied ineligible assignee; absence of a work assignee uses the unassigned queue, not deletion or a partial deactivation. Inbox/search reauthorize even if outbox delivery lags. Other tenant sessions remain valid. | `EMPLOYEE_DEACTIVATED`, `SESSIONS_REVOKED`, `PROJECT_GRANT_CHANGED`, `OWNERSHIP_REASSIGNED`, `TASK_ASSIGNEE_CHANGED` |

## Membership removal and notification delivery

Removing a team member does not revoke independent project membership. Removing project membership immediately revokes access derived from that grant; independent ADMIN authority remains. In the same transaction, move open work to supplied eligible replacements or the explicit unassigned queue. Retain tasks and historical attribution; do not restore prior permissions automatically.

Work events are in-app only. Invitation and account-security messages use transactional email, and mandatory security notices cannot be disabled. Push and general work-event email are deferred (D15).

## Task lifecycle (D09 approved with clarification)

```mermaid
stateDiagram-v2
  [*] --> TODO
  TODO --> IN_PROGRESS
  TODO --> CANCELLED
  IN_PROGRESS --> IN_REVIEW
  IN_PROGRESS --> BLOCKED
  IN_PROGRESS --> CANCELLED
  IN_REVIEW --> IN_PROGRESS
  IN_REVIEW --> BLOCKED
  IN_REVIEW --> DONE
  IN_REVIEW --> CANCELLED
  BLOCKED --> IN_PROGRESS
  BLOCKED --> CANCELLED
  DONE --> TODO
  CANCELLED --> TODO
```

| From | To | Who, additional guard |
|---|---|---|
| TODO | IN_PROGRESS | Assigned contributor or ADMIN/steward; active assignment required |
| IN_PROGRESS | IN_REVIEW | Assigned contributor or ADMIN/steward; active assignment required |
| IN_PROGRESS | BLOCKED | Assigned contributor or ADMIN/steward; reason required |
| IN_REVIEW | IN_PROGRESS | ADMIN/steward for requested rework; reason and active assignment required |
| IN_REVIEW | BLOCKED | ADMIN/steward; reason required |
| IN_REVIEW | DONE | ADMIN/steward; parent required children complete; record completion instant |
| BLOCKED | IN_PROGRESS | Assigned contributor or ADMIN/steward; active assignment required |
| TODO, IN_PROGRESS, IN_REVIEW, BLOCKED | CANCELLED | ADMIN/steward, reason required |
| DONE, CANCELLED | TODO | ADMIN/steward, reason required; clear current completion stamp, retain history and clear ineligible assignee |

No other edge is valid. No direct TODO→DONE. CANCELLED is not DONE. Preserve each status transition as historical activity, including prior/new status, actor, instant and reason when required. Subtasks use the same transition table but have no children. Checklist toggle is not a status transition. Authenticate and check resource state, actor scope and expected version; stable conflicts distinguish invalid states from permission denial. For this workflow a writable project is not archived or COMPLETED; PLANNED, ACTIVE and ON_HOLD allow work. COMPLETED/archived project or archived task prevents new/open work until reopened or restored as applicable. Bootstrap must produce at least one active MANAGER before creating a team or project because each needs an eligible lead/steward.

- Optional start/due use `YYYY-MM-DD` in the organization calendar, with start ≤ due if both set. Overdue iff the non-archived task belongs to a non-archived project, is not DONE/CANCELLED, and its non-null due date precedes today's date in the organization's IANA zone. Due today is not overdue; store activity/session timestamps as UTC instants.
- Required active subtask is complete only in DONE; required checklist item only when checked. Checklist-only progress = checked active items ÷ all active checklist items, unweighted and 0% when empty. Combined parent progress = completed active subtasks/checklist items ÷ all active subtasks/checklist items, rounded for display; include optional items, including cancelled active items in the denominator (not numerator). Use 0% when no items; gate DONE only on required items. Authorized steward may make a cancelled required item optional with audit before archiving; do not silently bypass the gate.
- Only ADMIN/steward assigns or reassigns non-terminal work to active contributors or clears assignment. Status does not change on reassignment; track previous assignee and recipient-safe notifications; start/review transitions require eligibility. If no eligible replacement is available on removal, open work moves to the explicit unassigned queue at its current lifecycle status for triage; unassigned is not a seventh status. Never delete work or historical attribution.
- No task hard delete under product roles; permanent purge is a separate operator operation under approved retention rules. Archive/restore with permission; archive only terminal work. Required children cannot be archived until optional; parent in terminal state must reopen before child changes. Archived tasks do not enter progress, overdue or default search; restoring preserves last status and historical assignee, reauthorizing before any new work. Use optimistic concurrency and transactional predicates for transitions, archive and completion.
