export interface RateLimitResult {
  allowed: boolean;
  current: number;
  remaining: number;
  resetInSeconds: number;
}

export interface IRedisService {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<number>;

  /**
   * Atomically verifies and consumes a single-use authentication nonce challenge.
   * If the challenge exists and matches the spaceId, it is immediately deleted and returns true.
   * If the challenge does not exist, has expired, or spaceId does not match, returns false.
   */
  consumeChallenge(nonce: string, expectedSpaceId: string): Promise<boolean>;

  /**
   * Distributed sliding-window or fixed-window rate limiter.
   */
  checkRateLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<RateLimitResult>;
}
