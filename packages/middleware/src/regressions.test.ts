import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { TenantContextStore } from '@reaatech/multi-tenant-mcp-tenant-resolver';
import { MiddlewareErrorCode } from '@reaatech/multi-tenant-mcp-types';
import { describe, expect, it, vi } from 'vitest';
import { createMultiTenantMiddleware } from './composer.js';

type Wrapped = (request: unknown) => Promise<unknown>;

function capture(config: Parameters<typeof createMultiTenantMiddleware>[0]): Wrapped {
  const setRequestHandler = vi.fn();
  const middleware = createMultiTenantMiddleware(config);
  middleware.handle({ setRequestHandler } as unknown as Server, 'tools/call', () => ({
    content: [{ type: 'text', text: 'ok' }],
  }));
  return setRequestHandler.mock.calls[0][1] as Wrapped;
}

describe('middleware security and accounting regressions', () => {
  it('rejects invalid tenant IDs placed directly in context', async () => {
    const store = new TenantContextStore();
    const wrapped = capture({ tenantContextStore: store });
    await expect(
      store.run({ tenantId: '../tenant', metadata: {}, resolvedAt: new Date() }, () =>
        wrapped({ params: { name: 'tool' } }),
      ),
    ).rejects.toMatchObject({ code: MiddlewareErrorCode.Unauthorized });
  });

  it('returns successful results when cost accounting fails', async () => {
    const store = new TenantContextStore();
    const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const wrapped = capture({
      tenantContextStore: store,
      costCalculator: { calculate: () => 1 },
      costTracker: {
        getAccount: () => {
          throw new Error('tracker unavailable');
        },
        recordEvent: vi.fn(),
      },
      tokenExtractor: () => ({ inputTokens: 1 }),
      logger,
    });
    const result = await store.run(
      { tenantId: 'tenant', metadata: {}, resolvedAt: new Date() },
      () => wrapped({ params: { name: 'tool' } }),
    );
    expect(result).toEqual({ content: [{ type: 'text', text: 'ok' }] });
    expect(logger.error).toHaveBeenCalledWith(
      'Cost accounting failed',
      expect.objectContaining({ tenantId: 'tenant' }),
    );
  });
});
