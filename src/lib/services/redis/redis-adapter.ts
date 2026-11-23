import Redis from "ioredis";
import type { IRedisService, RateLimitResult } from "./types";

/**
 * Standard Redis adapter using ioredis for distributed production deployments.
 */
export class IORedisService implements IRedisService {
  private client: Redis;

  constructor(connectionUrl: string) {
    this.client = new Redis(connectionUrl, {
      maxRetriesPerRequest: 2,
      lazyConnect: true,
      enableOfflineQueue: false,
    });
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, "EX", ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<number> {
    return this.client.del(key);
  }

  async consumeChallenge(nonce: string, expectedSpaceId: string): Promise<boolean> {
    // Atomic GET + DEL via Lua script to prevent race-condition replays
    const luaScript = `
      local val = redis.call('get', KEYS[1])
      if val == ARGV[1] then
        redis.call('del', KEYS[1])
        return 1
      else
        return 0
      end
    `;
    const res = await this.client.eval(luaScript, 1, `challenge:${nonce}`, expectedSpaceId);
    return res === 1;
  }

  async checkRateLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<RateLimitResult> {
    const rateKey = `ratelimit:${key}`;
    const pipeline = this.client.pipeline();
    pipeline.incr(rateKey);
    pipeline.ttl(rateKey);
    const results = await pipeline.exec();

    const current = (results?.[0]?.[1] as number) || 1;
    let ttl = (results?.[1]?.[1] as number) || -1;

    if (ttl === -1) {
      await this.client.expire(rateKey, windowSeconds);
      ttl = windowSeconds;
    }

    const remaining = Math.max(0, maxRequests - current);

    return {
      allowed: current <= maxRequests,
      current,
      remaining,
      resetInSeconds: Math.max(1, ttl),
    };
  }
}
