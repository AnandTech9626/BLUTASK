# BLUTASK Phase 01 RBAC permission matrix

This matrix reflects the [Phase 01 decision register](BLUTASK_PHASE_01_DECISIONS.md). Report metrics and final export rules are deferred under D11. No implementation is authorized by this document. `ADMIN`, `MANAGER` and `MEMBER` are organization roles. `VIEWER` is the only named project role. Ordinary project participation is a relationship (`access=CONTRIBUTOR`), not a fourth organization role. A manager's appointment as project steward and a team's lead are explicit scoped relationships. The project owner is the accountable employee (`ADMIN` or `MANAGER`), not a permission source. An appointed manager must also be an active contributor to that project.

| Action | ADMIN | MANAGER | MEMBER | VIEWER grant (non-admin) |
|---|---|---|---|---|
| Read own profile, preferences, inbox | Own | Own | Own | Own via organization role |
| Change own password/profile/preferences | Own | Own | Own | Own via organization role |
| Read basic active employee directory | Org | Org | Org | No added access |
| Read private administrative employee records/search | Org | No | No | No |
| Create/reinvite, activate via invite, deactivate, change roles | Org; protect last active admin and references | No | No | No |
| Read/update organization settings and view security audit | Org | No | No | No |
| Create team | Org | Yes; becomes its lead | No | No |
| Read team details/members | Any org team | Own team by membership/leadership | Own team by membership | No project-derived access |
| Edit team, add/remove ordinary team members, archive/restore team | Any org team | Led team | No | No |
| Appoint/replace team lead | Org | No after creation | No | No |
| Create project | Org | Yes; becomes steward; linked team, if any, must be led by them | No | No |
| Read project/tasks/subtasks/checklists/comments/activity | Org | Contributor, viewer, or appointed steward; respect view level | Granted project only | Granted project shared fields only |
| Edit project/status/dates; manage milestones; archive/restore | Org | Stewarded project | No | No |
| Transfer project owner, appoint/change project steward | Org | No | No | No |
| Add/remove project contributors and viewers | Org | Stewarded project; not stewardship | No | No |
| Grant or revoke MEMBER task creation | Org; eligible contributor on that project only | Stewarded project; same eligibility | No | No |
| Create task | Org | Stewarded project | Active project contributor with explicit task-creation grant; create unassigned only | No |
| Edit task fields | Org | Stewarded project | Assigned task, permitted field allowlist only | No |
| Assign, reassign or self-claim task; archive/restore; manage subtask structure and item order | Org; assignee eligibility still applies | Stewarded project; same eligibility | No | No |
| Perform task transitions | Workflow rules | Stewarded project or assigned contributor under workflow rules | Assigned contributor only, under workflow rules | No |
| Complete required checklist entries | Yes | Stewarded project or assigned parent task | Assigned parent task | No |
| Add comment, edit or tombstone own comment | Org | Steward or contributor | Contributor | No |
| Tombstone other comments | Org; reason + audit | Stewarded project; reason + audit | No | No |
| Read dashboard/calendar/search | Authorized scope | Authorized scope | Authorized scope | Only data already readable; no extra aggregates |
| Read reports/export | Organization visibility boundary; final metrics/export rules deferred (D11) | Stewarded scope only; final metrics/export rules deferred (D11) | No extra grant; final scope deferred (D11) | No extra grant; no write; final scope deferred (D11) |
| Hard-delete records | No application role; governed retention purge only | No | No | No |

## Evaluation order and explicit answers

1. Require bound tenant session, active organization membership, matching resource tenant and parent chain; then check operation and lifecycle gates. Tenant administrators have explicit organization authority, not cross-tenant authority. Archived resources are read-only except approved restore and essential ADMIN deactivation remediation (preserve ownership/grant integrity without reopening work); check parents first. Use permission predicates in reads, writes, counts, exports, results, shared activity, notifications and cache keys. Shared activity must not expose restricted audit metadata.
2. **Multiple teams/projects?** Yes to both; unique membership per employee/resource. **Multiple managed teams?** Yes; one lead per team, a manager can lead many. **Manage a project without leading the team?** Yes, through direct appointment; team membership, leadership, tags and project ownership confer no project permission by themselves (D04).
3. **Member task creation or assignment?** Creation is disabled by default; only `ADMIN` or the authorized project steward may explicitly enable it on an active MEMBER's contributor grant for that project. It permits creation of unassigned tasks only, never assignment, reassignment or self-claim. The backend checks the grant on every creation and rejects unauthorized assignment payloads. On assigned tasks, a MEMBER may update only allowlisted fields and permitted transitions/checklists; eligible contributors may post comments. The task field allowlist is a Phase 07 contract detail (D06, D09).
4. **Can VIEWER coexist with an organization role?** Yes. It restricts the non-admin in that project and adds no team visibility; steward plus VIEWER on the same project is invalid. An administrator independently retains organization permissions even if marked VIEWER. No external guests at launch. Enforce the project overlay across APIs, search, reports, comments and exports (D07).
5. **Team removal?** Immediately deny team-level scope; direct project access stays independent. Deny removal of an incumbent lead without an atomic replacement by ADMIN. **Project removal?** Immediately deny direct access except independent admin authority; reassign open tasks and subtasks to supplied eligible replacements or move them to an explicit unassigned queue in the same transaction; preserve the work and historical attribution. Deactivation also revokes active grants and tenant sessions; reactivation restores no old grants. An incumbent steward or owner cannot be removed via ordinary membership removal if they have a participation row; ADMIN first replaces their role (D05).
6. **Can ADMIN be deactivated?** Yes by another active ADMIN, never the final active ADMIN; prohibit self-deactivation in the app. Role changes cannot leave an invalid lead, steward or owner. Protect these checks against concurrent requests and revoke tenant sessions when role/status changes (D05).
7. **Who deletes a team/project?** No application hard-delete. Archive/restore by ADMIN or scoped lead/steward; only ADMIN transfers project ownership or stewardship or appoints replacement team leadership; permanent purge is operator-only under approved retention rules (D08, D12). Project owner candidates must be active ADMINs or MANAGERs in the tenant; leadership/stewardship candidates are active MANAGERs.

Return 401 for invalid sessions, 404 for inaccessible object or mismatched parent, and 403 when an authenticated actor may see the object but not perform the operation. Guard all methods server-side; front-end menus/routes are not authorities. Test every grant and denial with two tenants, active and inactive memberships, conflicting grants, archived parents, nested references and concurrent last-admin changes.
