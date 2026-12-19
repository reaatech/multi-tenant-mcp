import { assertValidTenantId } from '@reaatech/multi-tenant-mcp-types';
import type { ConfigValidator, TenantConfig, TenantConfigStore } from './types.js';

/**
 * Deep-clones a config object to ensure runtime isolation between
 * tenants. Uses `structuredClone` (Node 17+), which preserves Date,
 * Map, Set, and typed arrays and detects cycles. Functions and
 * class instances are unsupported and will throw.
 */
function deepClone<T>(value: T): T {
  return structuredClone(value);
}

function isPlainRecord(value: unknown): value is TenantConfig {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function assertSafeKey(key: string): void {
  if (key === '__proto__' || key === 'prototype' || key === 'constructor') {
    throw new Error(`Unsafe configuration key: ${key}`);
  }
}

function assertSafeConfig(config: TenantConfig): void {
  if (!isPlainRecord(config)) return;
  for (const [key, value] of Object.entries(config)) {
    assertSafeKey(key);
    if (isPlainRecord(value)) assertSafeConfig(value);
  }
}

function deepMerge(base: TenantConfig, overrides: TenantConfig): TenantConfig {
  const result: TenantConfig = {};
  for (const [key, value] of Object.entries(base)) {
    assertSafeKey(key);
    result[key] = value;
  }
  for (const [key, value] of Object.entries(overrides)) {
    assertSafeKey(key);
    if (isPlainRecord(value) && isPlainRecord(result[key])) {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Manages tenant configurations with validation, inheritance, and runtime isolation.
 */
export class TenantConfigManager {
  constructor(
    private readonly store: TenantConfigStore,
    private readonly validator?: ConfigValidator,
    private readonly baseConfig: TenantConfig = {},
  ) {
    assertSafeConfig(baseConfig);
  }

  /**
   * Retrieve the effective configuration for a tenant.
   *
   * The effective config is `baseConfig` deep-merged with the tenant's
   * stored overrides. The result is deep-cloned to prevent mutations
   * from leaking across boundaries.
   */
  async get(tenantId: string): Promise<TenantConfig> {
    assertValidTenantId(tenantId);
    const stored = await this.store.get(tenantId);
    const effective = stored ? deepMerge(this.baseConfig, stored) : deepClone(this.baseConfig);
    return deepClone(effective);
  }

  /**
   * Store configuration for a tenant.
   *
   * The config is validated (if a validator is configured) and deep-cloned
   * before storage to ensure isolation.
   */
  async set(tenantId: string, config: TenantConfig): Promise<void> {
    assertValidTenantId(tenantId);
    const toStore = this.validator ? this.validator.validate(config) : config;
    assertSafeConfig(toStore);
    await this.store.set(tenantId, deepClone(toStore));
  }

  /**
   * Delete a tenant's configuration.
   */
  async delete(tenantId: string): Promise<void> {
    assertValidTenantId(tenantId);
    await this.store.delete(tenantId);
  }
}
