import { errors } from './errors.js';

// Organization-scoped data access foundation.
// This module filters by organization only; it does NOT perform role authorization.
// Future authentication middleware supplies the trusted organization context; client
// input must never be trusted as proof of membership.

export function requireOrgContext(context = {}) {
  const orgId = context?.organizationId;
  if (!orgId || typeof orgId !== 'string' || orgId.trim() === '') {
    throw errors.unauthorized('Organization context is required.');
  }
  return orgId;
}

// Merge the organization predicate into a tenant read. Missing org context fails closed.
export function scopeByOrg(orgId, where = {}) {
  if (!orgId || typeof orgId !== 'string' || orgId.trim() === '') {
    throw errors.unauthorized('Organization context is required.');
  }
  return { ...where, orgId };
}

// Verification helpers treat cross-organization references as "not found" so a
// caller cannot distinguish a foreign-org id from a missing id. Callers must run
// these inside a transaction that performs the subsequent write.
async function findInOrg(tx, model, { orgId, id, select }) {
  const row = await tx[model].findFirst({ where: { id, orgId }, select });
  if (!row) throw errors.notFound('Resource not found.');
  return row;
}

export const requireMemberInOrg = (tx, { orgId, memberId }) =>
  findInOrg(tx, 'organizationMember', { orgId, id: memberId, select: { id: true } });

export const requireTeamInOrg = (tx, { orgId, teamId }) =>
  findInOrg(tx, 'team', { orgId, id: teamId, select: { id: true } });

export const requireProjectInOrg = (tx, { orgId, projectId }) =>
  findInOrg(tx, 'project', { orgId, id: projectId, select: { id: true } });

export const requireTaskInOrg = (tx, { orgId, taskId }) =>
  findInOrg(tx, 'task', { orgId, id: taskId, select: { id: true } });
