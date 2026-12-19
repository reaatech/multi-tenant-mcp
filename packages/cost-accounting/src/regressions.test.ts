import { describe, expect, it } from 'vitest';
import { InMemoryCostTracker } from './tracker.js';

describe('accounting and logging regressions', () => {
  it('returns account snapshots and rejects invalid values', () => {
    const tracker = new InMemoryCostTracker();
    tracker.recordEvent(
      { tenantId: 'tenant', itemName: 'tool', itemType: 'tool', timestamp: new Date() },
      1,
    );
    const account = tracker.getAccount('tenant');
    account.totalCost = 99;
    expect(tracker.getAccount('tenant').totalCost).toBe(1);
    expect(() =>
      tracker.recordEvent(
        { tenantId: 'tenant', itemName: 'tool', itemType: 'tool', timestamp: new Date() },
        Number.NaN,
      ),
    ).toThrow(RangeError);
  });
});
