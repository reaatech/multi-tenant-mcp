import { describe, expect, it, vi } from 'vitest';
import { ConsoleTenantLogger } from './logger.js';

describe('logger resilience regressions', () => {
  it('does not throw for circular metadata', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const metadata: Record<string, unknown> = {};
    metadata.self = metadata;
    const logger = new ConsoleTenantLogger();
    expect(() => logger.error('message', metadata)).not.toThrow();
    error.mockRestore();
  });
});
