import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RedisRateLimitStore } from './redis-store.js';

describe('RedisRateLimitStore', () => {
  const createMockRedis = () => {
    const data = new Map<string, string>();
    return {
      eval: vi.fn(
        async (
          _script: string,
          options: { keys: string[]; arguments: string[] },
        ): Promise<number[]> => {
          const [requestKey, tokenKey] = options.keys;
          const [requestedText, maxRequestsText, maxTokensText, incrementText] = options.arguments;
          const requested = Number(requestedText);
          const maxRequests = Number(maxRequestsText);
          const maxTokens = Number(maxTokensText);
          let requests = Number(data.get(requestKey) ?? 0);
          let tokens = Number(data.get(tokenKey) ?? 0);
          const allowed = requests < maxRequests && tokens + requested <= maxTokens;
          if (incrementText === '1' && allowed) {
            requests += 1;
            tokens += requested;
            data.set(requestKey, String(requests));
            if (requested > 0) data.set(tokenKey, String(tokens));
          }
          return [allowed ? 1 : 0, requests, tokens];
        },
      ),
      _data: data,
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should allow requests within limit', async () => {
    const redis = createMockRedis();
    const store = new RedisRateLimitStore(redis as never, {
      requestsPerMinute: 5,
      tokensPerMinute: 100,
    });

    const result = await store.check('t1', 10, true);
    expect(result.allowed).toBe(true);
    expect(result.remainingRequests).toBe(4);
    expect(result.remainingTokens).toBe(90);
  });

  it('should deny requests that exceed request limit', async () => {
    const redis = createMockRedis();
    const store = new RedisRateLimitStore(redis as never, {
      requestsPerMinute: 2,
      tokensPerMinute: 100,
    });

    await store.check('t1', 0, true);
    await store.check('t1', 0, true);
    const result = await store.check('t1', 0, true);

    expect(result.allowed).toBe(false);
    expect(result.remainingRequests).toBe(0);
  });

  it('should deny requests that exceed token limit', async () => {
    const redis = createMockRedis();
    const store = new RedisRateLimitStore(redis as never, {
      requestsPerMinute: 100,
      tokensPerMinute: 50,
    });

    await store.check('t1', 30, true);
    const result = await store.check('t1', 30, true);

    expect(result.allowed).toBe(false);
  });

  it('should not increment when increment is false (peek)', async () => {
    const redis = createMockRedis();
    const store = new RedisRateLimitStore(redis as never, {
      requestsPerMinute: 1,
      tokensPerMinute: 100,
    });

    const peek = await store.check('t1', 0, false);
    expect(peek.allowed).toBe(true);
    expect(peek.remainingRequests).toBe(1);

    const after = await store.check('t1', 0, true);
    expect(after.remainingRequests).toBe(0);
  });

  it('should track tenants independently', async () => {
    const redis = createMockRedis();
    const store = new RedisRateLimitStore(redis as never, {
      requestsPerMinute: 1,
      tokensPerMinute: 100,
    });

    await store.check('t1', 0, true);
    const t2Result = await store.check('t2', 0, true);
    expect(t2Result.allowed).toBe(true);

    const t1Result = await store.check('t1', 0, true);
    expect(t1Result.allowed).toBe(false);
  });

  it('does not exceed the request limit under concurrency', async () => {
    const redis = createMockRedis();
    const store = new RedisRateLimitStore(redis as never, {
      requestsPerMinute: 5,
      tokensPerMinute: 1000,
    });
    const results = await Promise.all(
      Array.from({ length: 20 }, () => store.check('tenant', 0, true)),
    );
    expect(results.filter((result) => result.allowed)).toHaveLength(5);
    expect((await store.check('tenant', 0, true)).allowed).toBe(false);
  });

  it('rejects negative token counts and invalid limits', async () => {
    const redis = createMockRedis();
    expect(
      () =>
        new RedisRateLimitStore(redis as never, {
          requestsPerMinute: 0,
          tokensPerMinute: 10,
        }),
    ).toThrow(RangeError);
    const store = new RedisRateLimitStore(redis as never, {
      requestsPerMinute: 1,
      tokensPerMinute: 10,
    });
    await expect(store.check('tenant', -1, true)).rejects.toThrow(RangeError);
    expect(redis.eval).not.toHaveBeenCalled();
  });
});
