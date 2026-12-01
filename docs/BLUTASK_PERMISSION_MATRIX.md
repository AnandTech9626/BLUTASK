# BLUTASK permission matrix — proposed

Review and approve in Phase 01; implement and test starting in Phase 04. No policy is enforced by Phase 00 because there are no protected resources. Organization roles are `ADMIN`, `MANAGER`, `MEMBER`. `VIEWER` is a project-scoped read-only grant, not an organization role or external guest account. An active organization membership is still required.

| Action | ADMIN | MANAGER | MEMBER | Project VIEWER |
|---|---|---|---|---|
| View organization profile and basic directory | Organization-wide | Organization-wide | Organization-wide, limited fields | No additional grant |
| Edit organization settings; view security audit | Yes | No | No | No |
| Invite, deactivate or change employee roles | Yes, protect last admin | No | No | No |
| Edit own profile/preferences | Own | Own | Own | Own via org role only |
| View private employee data | Only approved admin workflows | No by default | Own | No |
| Create team | Yes | Yes; creator explicitly becomes steward | No | No |
| Read team details/roster | Any | Member or steward | Member | No additional grant |
| Rename/archive team; manage team membership | Any | Stewarded team | No | No |
| Create project | Yes | For stewarded team | No | No |
| Read project and permitted tasks, comments, schedule | Any | Project grant or stewarded project | Project grant | Explicit project only; shared content, no restricted metadata |
| Edit project settings and archive | Any | Stewarded project | No | No |
| Manage project grants | Any | Stewarded project; no grant of stewardship | No | No |
| Create tasks and assign/reassign | Any | Stewarded project | No | No |
| Edit task metadata, schedule or workflow definition | Any | Stewarded project | No | No |
| Transition task; edit its subtasks/checklist | Any allowed transition | Stewarded project or assignee with contributor access | Assigned only; permitted transitions | No |
| Post/edit comments | Post; edit own | Post with contributor or stewardship, edit own | Post with contributor, edit own | No |
| Moderate or remove another user's comment | Yes, audited | Stewarded project, audited | No | No |
| Read dashboard, search, calendar, notifications | Authorized underlying scope; own inbox | Authorized underlying scope; own inbox | Authorized underlying scope; own inbox | No additional aggregate or inbox grant; project-scoped read only |
| Export project/organization reports | Tenant scoped, audited | Stewarded project, audited | No | No |
| Hard delete tenant/project records | Not exposed; dedicated retention procedure | No | No | No |

## Evaluation and invariants

1. Require authenticated session, active identity, exact tenant and active membership; org suspension denies access regardless of role. Bind every resource and nested child to the tenant and its parent. Use the same checks for reads, writes and bulk requests.
2. `ADMIN` has tenant-wide authority under the explicit matrix; no cross-tenant authority. `MANAGER` stewardship is stored as an explicit team/project relationship, not implied by org role. Team membership alone does not grant project access; project creation explicitly stores project stewardship. Only admins grant/transfer stewardship; revoke it on manager downgrade or offboarding.
3. A project membership is either ordinary participation (inherits permitted org-role actions) or `VIEWER`. `VIEWER` is read-only on that project for non-admins. Prevent conflicting stewardship/contributor/VIEWER records and reject assigning tasks to viewers. An administrator always retains tenant administration permissions. Project viewer access never expands directory, cross-project access or data export rights.
4. Assignees must remain active project contributors. When participation is removed, revoke access immediately and clear or reassign open tasks using an audited transaction. Update permissions on each request, including queries, caches, notification deliveries and direct links; do not rely on UI or stale tokens.
5. Audit grants, revocations, role changes, moderation, exports and sensitive writes. Block removing/downgrading the last active admin including concurrently. Use 401 for unauthenticated requests; use a consistent 404 for inaccessible object IDs when necessary to avoid disclosing existence, and 403 for known but forbidden actions.

Test allow/deny pairs for each policy with at least two tenants, all roles, a deactivated account, mismatched nested IDs, offboarded assignees and untrusted calls directly to REST. Include last-admin concurrency, viewer writes, export/aggregate leakage and revocation of a previously valid session.
