import { createClient } from 'redis';
import { describe, expect, it } from 'vitest';
import { RedisRateLimitStore } from './redis-store.js';

const redisUrl = process.env.TEST_REDIS_URL;
const describeLive = redisUrl ? describe : describe.skip;

describeLive('RedisRateLimitStore live integration', () => {
  it('enforces atomic limits under concurrent load', async () => {
    if (!redisUrl) throw new Error('TEST_REDIS_URL is required');
    const client = createClient({ url: redisUrl });
    await client.connect();
    const tenant = `live-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    try {
      const store = new RedisRateLimitStore(client as never, {
        requestsPerMinute: 7,
        tokensPerMinute: 1000,
      });
      const results = await Promise.all(
        Array.from({ length: 50 }, () => store.check(tenant, 1, true)),
      );
      expect(results.filter((result) => result.allowed)).toHaveLength(7);
      expect((await store.check(tenant, 1, true)).allowed).toBe(false);
    } finally {
      const keys = await client.keys(`mtm:ratelimit:{${tenant}}:*`);
      if (keys.length) await client.del(keys);
      await client.quit();
    }
  });
});
