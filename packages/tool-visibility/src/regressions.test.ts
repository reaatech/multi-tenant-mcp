import { describe, expect, it } from 'vitest';
import { VisibilityEngineImpl } from './engine.js';

describe('visibility fail-closed regressions', () => {
  it('denies dynamic policies without an evaluator', async () => {
    const engine = new VisibilityEngineImpl({ tenant: { type: 'dynamic' } }, true);
    expect(await engine.isVisible('tool', 'tenant')).toBe(false);
  });

  it('denies unknown policy types', async () => {
    const engine = new VisibilityEngineImpl({
      tenant: { type: 'unknown' } as unknown as { type: 'allow' },
    });
    expect(await engine.isVisible('tool', 'tenant')).toBe(false);
  });

  it('ignores inherited policy properties', async () => {
    const engine = new VisibilityEngineImpl({}, false);
    expect(await engine.isVisible('tool', '__proto__')).toBe(false);
  });
});
