import type { RateLimitConfig } from './types.js';

export function assertValidRateLimitConfig(config: RateLimitConfig): void {
  if (!Number.isInteger(config.requestsPerMinute) || config.requestsPerMinute < 1) {
    throw new RangeError('requestsPerMinute must be a positive integer');
  }
  if (!Number.isInteger(config.tokensPerMinute) || config.tokensPerMinute < 1) {
    throw new RangeError('tokensPerMinute must be a positive integer');
  }
}

export function assertValidTokenCount(tokens: number): void {
  if (!Number.isSafeInteger(tokens) || tokens < 0) {
    throw new RangeError('tokens must be a non-negative safe integer');
  }
}
