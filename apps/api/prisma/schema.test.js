import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const schemaPath = fileURLToPath(new URL('./schema.prisma', import.meta.url));
const migrationPath = fileURLToPath(new URL('./migrations/20251201000000_init/migration.sql', import.meta.url));
const schema = readFileSync(schemaPath, 'utf8');
const migration = readFileSync(migrationPath, 'utf8');

const models = [
  'Organization', 'User', 'OrganizationMember', 'Invitation', 'Team', 'TeamMember',
  'Project', 'ProjectMember', 'Label', 'ProjectMilestone', 'Task', 'TaskLabel',
  'TaskStatusHistory', 'Subtask', 'ChecklistItem', 'Comment', 'CommentMention',
  'Notification', 'AuditEvent',
];
const tables = [
  'organizations', 'users', 'organization_members', 'invitations', 'teams', 'team_members',
  'projects', 'project_members', 'labels', 'project_milestones', 'tasks', 'task_labels',
  'task_status_history', 'subtasks', 'checklist_items', 'comments', 'comment_mentions',
  'notifications', 'audit_events',
];

describe('tenant-aware schema', () => {
  it('defines the approved organization roles and six task states', () => {
    expect(schema).toContain('enum OrgRole');
    expect(schema).toMatch(/enum OrgRole \{\s*ADMIN\s*MANAGER\s*MEMBER\s*\}/);
    expect(schema).toContain('enum TaskStatus');
    for (const status of ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE', 'CANCELLED']) {
      expect(schema).toContain(status);
    }
  });

  it('declares every planned model and matching table mapping', () => {
    for (const model of models) expect(schema).toContain(`model ${model}`);
    for (const table of tables) expect(migration).toContain(`CREATE TABLE "${table}"`);
  });

  it('scopes tenant-bound rows with an organization id', () => {
    for (const model of models) {
      if (model === 'Organization' || model === 'User') continue;
      const block = schema.split(`model ${model}`)[1]?.split('\n\n')[0] ?? '';
      expect(block, model).toContain('orgId');
    }
  });

  it('encodes D06: MEMBER task creation disabled by default on project grants', () => {
    expect(schema).toMatch(/canCreateTasks\s+Boolean\s+@default\(false\)/);
    expect(migration).toContain('"can_create_tasks" BOOLEAN NOT NULL DEFAULT false');
  });

  it('models the explicit unassigned queue as a nullable assignee', () => {
    expect(schema).toMatch(/model Task \{[\s\S]*?assigneeId\s+String\?/);
  });

  it('stores date-only deadlines and UTC instants', () => {
    expect(schema).toContain('@db.Date');
    expect(migration).toContain('TIMESTAMPTZ(6)');
    expect(migration).toContain('DATE');
  });

  it('uses restrictive deletes on business and audit records', () => {
    const historical = ['OrganizationMember', 'Invitation', 'Team', 'TeamMember', 'Project', 'ProjectMember', 'Task', 'TaskStatusHistory', 'Subtask', 'ChecklistItem', 'Comment', 'Notification', 'AuditEvent'];
    for (const model of historical) {
      const block = schema.split(`model ${model}`)[1]?.split('\n\n')[0] ?? '';
      expect(block, model).not.toMatch(/onDelete:\s*Cascade/);
    }
  });

  it('records every task status transition for history', () => {
    expect(schema).toContain('model TaskStatusHistory');
    expect(schema).toMatch(/fromStatus\s+TaskStatus\?/);
    expect(schema).toMatch(/toStatus\s+TaskStatus/);
  });

  it('uses a constrained organization status enum', () => {
    expect(schema).toContain('enum OrganizationStatus');
    expect(migration).toContain('CREATE TYPE "OrganizationStatus" AS ENUM (\'PROVISIONING\', \'ACTIVE\', \'SUSPENDED\')');
  });

  it('enforces parent-org composite foreign keys at the database level', () => {
    for (const constraint of [
      'team_members_org_id_team_id_fkey',
      'project_members_org_id_project_id_fkey',
      'tasks_org_id_project_id_fkey',
      'subtasks_org_id_task_id_fkey',
      'checklist_items_org_id_task_id_fkey',
      'comments_org_id_task_id_fkey',
      'labels_org_id_project_id_fkey',
      'project_milestones_org_id_project_id_fkey',
    ]) {
      expect(migration, constraint).toContain(`ADD CONSTRAINT "${constraint}"`);
    }
  });

  it('gives updated_at a database default for raw inserts', () => {
    expect(migration).toMatch(/"updated_at" TIMESTAMPTZ\(6\) NOT NULL DEFAULT CURRENT_TIMESTAMP/);
  });

  // R1–R3 (Phase 03.4): composite member/lead/recipient references.
  // Static assertions only — PostgreSQL constraint execution is deferred to the
  // Phase 03.3 verification plan and is NOT claimed by these tests.
  it('encodes R1 invitation member as a composite org-scoped FK', () => {
    expect(schema).toContain('@@unique([orgId, id])');
    expect(schema).toContain('member OrganizationMember @relation(fields: [orgId, memberId], references: [orgId, id], onDelete: Restrict)');
    expect(migration).toContain('ADD CONSTRAINT "invitations_org_id_member_id_fkey" FOREIGN KEY ("org_id", "member_id") REFERENCES "organization_members"("org_id", "id")');
  });

  it('encodes R2 team lead as a composite org-scoped FK and keeps lead required', () => {
    expect(schema).toContain('lead OrganizationMember @relation("TeamLead", fields: [orgId, leadId], references: [orgId, id], onDelete: Restrict)');
    expect(migration).toContain('ADD CONSTRAINT "teams_org_id_lead_id_fkey" FOREIGN KEY ("org_id", "lead_id") REFERENCES "organization_members"("org_id", "id")');
    // D04: a team always has a lead, so null leads are rejected by NOT NULL.
    expect(migration).toMatch(/"lead_id" TEXT NOT NULL/);
  });

  it('encodes R3 notification recipient as a composite org-scoped FK', () => {
    expect(schema).toContain('recipient OrganizationMember @relation(fields: [orgId, recipientId], references: [orgId, id], onDelete: Restrict)');
    expect(migration).toContain('ADD CONSTRAINT "notifications_org_id_recipient_id_fkey" FOREIGN KEY ("org_id", "recipient_id") REFERENCES "organization_members"("org_id", "id")');
  });

  it('adds the composite uniqueness that R1–R3 reference', () => {
    expect(migration).toContain('CREATE UNIQUE INDEX "organization_members_org_id_id_key" ON "organization_members"("org_id", "id")');
  });
});
