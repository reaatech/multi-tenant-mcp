import { assertValidTenantId, type TenantContext } from '@reaatech/multi-tenant-mcp-types';
import type { APIKeyTenantResolverConfig, ResolveRequest, TenantResolver } from './types.js';

/** Resolves tenant identity from an API key header. */
export class APIKeyTenantResolver implements TenantResolver {
  constructor(private readonly config: APIKeyTenantResolverConfig) {}

  async resolve(request: ResolveRequest): Promise<TenantContext | null> {
    const raw = request.headers[this.config.headerName.toLowerCase()];
    const apiKey = Array.isArray(raw) ? raw[0] : raw;
    if (!apiKey || typeof apiKey !== 'string' || apiKey.length > 4096) return null;

    const result = await this.config.lookup(apiKey);
    if (!result) return null;
    try {
      assertValidTenantId(result.tenantId);
    } catch {
      return null;
    }
    return result;
  }
}
