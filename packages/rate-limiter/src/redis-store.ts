import { assertValidTenantId } from '@reaatech/multi-tenant-mcp-types';
import type { RedisClientType } from 'redis';
import type { RateLimitConfig, RateLimitResult, RateLimitStore } from './types.js';
import { assertValidRateLimitConfig, assertValidTokenCount } from './validation.js';

const CHECK_SCRIPT = `
local requests = tonumber(redis.call('GET', KEYS[1])) or 0
local tokens = tonumber(redis.call('GET', KEYS[2])) or 0
local requested = tonumber(ARGV[1])
local maxRequests = tonumber(ARGV[2])
local maxTokens = tonumber(ARGV[3])
local increment = ARGV[4] == '1'
local ttl = tonumber(ARGV[5])
local allowed = 0
if requests < maxRequests and tokens + requested <= maxTokens then
  allowed = 1
end
if increment and allowed == 1 then
  requests = requests + 1
  tokens = tokens + requested
  redis.call('INCRBY', KEYS[1], 1)
  redis.call('PEXPIRE', KEYS[1], ttl)
  if requested > 0 then
    redis.call('INCRBY', KEYS[2], requested)
    redis.call('PEXPIRE', KEYS[2], ttl)
  end
end
return {allowed, requests, tokens}
`;

/** Redis-backed atomic fixed-window rate limits. */
export class RedisRateLimitStore implements RateLimitStore {
  constructor(
    private readonly redis: RedisClientType,
    private readonly config: RateLimitConfig,
    private readonly keyPrefix = 'mtm:ratelimit',
  ) {
    assertValidRateLimitConfig(config);
    if (!/^[a-zA-Z0-9_.:-]+$/.test(keyPrefix)) {
      throw new TypeError('Redis keyPrefix contains unsupported characters');
    }
  }

  async check(tenantId: string, tokens: number, increment: boolean): Promise<RateLimitResult> {
    assertValidTenantId(tenantId);
    assertValidTokenCount(tokens);
    const bucket = this.currentBucket();
    const tenantKey = `{${tenantId}}`;
    const requestKey = `${this.keyPrefix}:${tenantKey}:${bucket}:requests`;
    const tokenKey = `${this.keyPrefix}:${tenantKey}:${bucket}:tokens`;
    const result = await this.redis.eval(CHECK_SCRIPT, {
      keys: [requestKey, tokenKey],
      arguments: [
        String(tokens),
        String(this.config.requestsPerMinute),
        String(this.config.tokensPerMinute),
        increment ? '1' : '0',
        '60000',
      ],
    });
    if (!Array.isArray(result) || result.length !== 3) {
      throw new Error('Unexpected Redis rate-limit response');
    }
    const [allowed, currentRequests, currentTokens] = result.map(Number);
    return {
      allowed: allowed === 1,
      remainingRequests: Math.max(0, this.config.requestsPerMinute - currentRequests),
      remainingTokens: Math.max(0, this.config.tokensPerMinute - currentTokens),
      resetAt: this.nextBucketTimestamp(),
    };
  }

  private currentBucket(): string {
    const now = new Date();
    return `${String(now.getUTCFullYear())}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}T${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')}`;
  }

  private nextBucketTimestamp(): number {
    const now = new Date();
    return Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes() + 1,
      0,
      0,
    );
  }
}
