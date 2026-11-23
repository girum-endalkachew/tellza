import type { IRedisService, RateLimitResult } from "./types";

interface MemoryEntry {
  value: string;
  expiresAt: number | null; // Milliseconds timestamp
}

/**
 * In-memory adapter strictly for local development and automated testing.
 * Implements atomic single-use nonce consumption and exact TTL expiration.
 */
export class InMemoryRedisService implements IRedisService {
  private store = new Map<string, MemoryEntry>();
  private rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

  private purgeExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.expiresAt !== null && entry.expiresAt <= now) {
        this.store.delete(key);
      }
    }
    for (const [key, bucket] of this.rateLimitBuckets.entries()) {
      if (bucket.resetAt <= now) {
        this.rateLimitBuckets.delete(key);
      }
    }
  }

  async get(key: string): Promise<string | null> {
    this.purgeExpired();
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : null;
    this.store.set(key, { value, expiresAt });
  }

  async del(key: string): Promise<number> {
    const existed = this.store.delete(key);
    return existed ? 1 : 0;
  }

  async consumeChallenge(nonce: string, expectedSpaceId: string): Promise<boolean> {
    this.purgeExpired();
    const key = `challenge:${nonce}`;
    const entry = this.store.get(key);

    if (!entry) {
      return false;
    }

    if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return false;
    }

    if (entry.value !== expectedSpaceId) {
      return false;
    }

    // Single-use: delete immediately upon match to prevent replay
    this.store.delete(key);

    return true;
  }

  async checkRateLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<RateLimitResult> {
    this.purgeExpired();
    const now = Date.now();
    const bucketKey = `ratelimit:${key}`;
    const bucket = this.rateLimitBuckets.get(bucketKey);

    if (!bucket || bucket.resetAt <= now) {
      this.rateLimitBuckets.set(bucketKey, {
        count: 1,
        resetAt: now + windowSeconds * 1000,
      });
      return {
        allowed: true,
        current: 1,
        remaining: maxRequests - 1,
        resetInSeconds: windowSeconds,
      };
    }

    bucket.count += 1;
    const remaining = Math.max(0, maxRequests - bucket.count);
    const resetInSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    return {
      allowed: bucket.count <= maxRequests,
      current: bucket.count,
      remaining,
      resetInSeconds,
    };
  }
}
