import { sign } from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { HeaderTenantResolver } from './header-resolver.js';
import { JWTTenantResolver } from './jwt-resolver.js';

describe('tenant resolver validation regressions', () => {
  it('rejects tenant IDs unsafe for downstream stores', () => {
    const resolver = new HeaderTenantResolver({ header: 'x-tenant' });
    expect(resolver.resolve({ headers: { 'x-tenant': '../other' } })).toBeNull();
  });

  it('rejects JWT tenant claims that are empty or unsafe', () => {
    const secret = 'secret';
    const resolver = new JWTTenantResolver({ claim: 'tenant_id', secret });
    for (const tenantId of ['', '../other']) {
      const token = sign({ tenant_id: tenantId }, secret);
      expect(resolver.resolve({ headers: { authorization: `Bearer ${token}` } })).toBeNull();
    }
  });

  it('enforces configured JWT algorithms', () => {
    const secret = 'secret';
    const token = sign({ tenant_id: 'tenant' }, secret, { algorithm: 'HS256' });
    const resolver = new JWTTenantResolver({
      claim: 'tenant_id',
      secret,
      algorithms: ['RS256'],
    });
    expect(resolver.resolve({ headers: { authorization: `Bearer ${token}` } })).toBeNull();
  });
});
