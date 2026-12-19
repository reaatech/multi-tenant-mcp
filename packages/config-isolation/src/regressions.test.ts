import { describe, expect, it } from 'vitest';
import { TenantConfigManager } from './manager.js';
import { InMemoryConfigStore } from './memory-store.js';
import { ConfigMigrationRunner } from './migration.js';

describe('configuration isolation regressions', () => {
  it('deep-clones values at the store boundary', async () => {
    const store = new InMemoryConfigStore();
    const original = { nested: { value: 1 } };
    await store.set('tenant', original);
    original.nested.value = 2;
    const loaded = await store.get('tenant');
    expect(loaded).toEqual({ nested: { value: 1 } });
    if (loaded?.nested && typeof loaded.nested === 'object') {
      (loaded.nested as { value: number }).value = 3;
    }
    expect(await store.get('tenant')).toEqual({ nested: { value: 1 } });
  });

  it('rejects prototype-polluting configuration keys', async () => {
    const store = new InMemoryConfigStore();
    const manager = new TenantConfigManager(store);
    const malicious = JSON.parse('{"__proto__":{"polluted":true}}') as Record<string, unknown>;
    await expect(manager.set('tenant', malicious)).rejects.toThrow('Unsafe configuration key');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('rejects malformed migration versions', () => {
    const runner = new ConfigMigrationRunner([{ version: '1.0.0', migrate: (config) => config }]);
    expect(() => runner.run({}, 'not-a-version')).toThrow('Invalid migration version');
  });
});
