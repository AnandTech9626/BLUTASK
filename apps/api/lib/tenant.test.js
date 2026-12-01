import { describe, expect, it } from 'vitest';
import { requireMemberInOrg, requireOrgContext, requireProjectInOrg, scopeByOrg } from './tenant.js';

describe('requireOrgContext', () => {
  it('fails closed when organization context is missing', () => {
    expect(() => requireOrgContext()).toThrow(/Organization context is required/);
    expect(() => requireOrgContext({})).toThrow(/Organization context is required/);
    expect(() => requireOrgContext({ organizationId: ' ' })).toThrow(/Organization context is required/);
  });

  it('returns the trusted organization id', () => {
    expect(requireOrgContext({ organizationId: 'org_1' })).toBe('org_1');
  });
});

describe('scopeByOrg', () => {
  it('merges the organization predicate and fails without context', () => {
    expect(scopeByOrg('org_1', { status: 'TODO' })).toEqual({ status: 'TODO', orgId: 'org_1' });
    expect(() => scopeByOrg('')).toThrow(/Organization context is required/);
  });
});

describe('organization verification helpers', () => {
  const found = { id: 'x' };
  function tx(row) {
    return {
      organizationMember: { findFirst: async () => row },
      project: { findFirst: async () => row },
    };
  }

  it('treats cross-organization references as not found', async () => {
    await expect(requireMemberInOrg(tx(null), { orgId: 'org_1', memberId: 'm_1' })).rejects.toMatchObject({ status: 404 });
    await expect(requireProjectInOrg(tx(null), { orgId: 'org_1', projectId: 'p_1' })).rejects.toMatchObject({ status: 404 });
  });

  it('resolves in-organization references', async () => {
    await expect(requireMemberInOrg(tx(found), { orgId: 'org_1', memberId: 'm_1' })).resolves.toEqual(found);
  });
});
