import { assertValidTenantId } from '@reaatech/multi-tenant-mcp-types';
import type { TenantConfig, TenantConfigStore } from './types.js';

export class InMemoryConfigStore implements TenantConfigStore {
  private readonly configs = new Map<string, TenantConfig>();

  get(tenantId: string): Promise<TenantConfig | null> {
    assertValidTenantId(tenantId);
    const config = this.configs.get(tenantId);
    return Promise.resolve(config ? structuredClone(config) : null);
  }

  set(tenantId: string, config: TenantConfig): Promise<void> {
    assertValidTenantId(tenantId);
    this.configs.set(tenantId, structuredClone(config));
    return Promise.resolve();
  }

  delete(tenantId: string): Promise<void> {
    assertValidTenantId(tenantId);
    this.configs.delete(tenantId);
    return Promise.resolve();
  }
}
