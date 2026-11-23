import type { IRedisService, RateLimitResult } from "./types";
import { InMemoryRedisService } from "./memory-adapter";
import { IORedisService } from "./redis-adapter";
import { UpstashRedisService } from "./upstash-adapter";

class FailClosedRedisService implements IRedisService {
  private fail(): never {
    throw new Error(
      "SECURITY_ERROR: Production Redis service is unconfigured. Operations fail-closed to prevent replay attacks and abuse."
    );
  }

  async get(): Promise<string | null> {
    this.fail();
  }
  async set(): Promise<void> {
    this.fail();
  }
  async del(): Promise<number> {
    this.fail();
  }
  async consumeChallenge(): Promise<boolean> {
    this.fail();
  }
  async checkRateLimit(): Promise<RateLimitResult> {
    this.fail();
  }
}

const globalForRedis = globalThis as unknown as {
  redisService: IRedisService | undefined;
};

export function getRedisService(): IRedisService {
  if (globalForRedis.redisService) {
    return globalForRedis.redisService;
  }

  const isProduction = process.env.NODE_ENV === "production";
  const strictFailClosed = process.env.STRICT_FAIL_CLOSED === "true";
  const redisUrl = process.env.REDIS_URL;
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  let service: IRedisService;

  if (upstashUrl && upstashToken) {
    service = new UpstashRedisService(upstashUrl, upstashToken);
  } else if (redisUrl) {
    service = new IORedisService(redisUrl);
  } else if (isProduction && strictFailClosed) {
    console.error(
      "CRITICAL: Running in production with STRICT_FAIL_CLOSED=true without REDIS_URL or Upstash credentials. Initializing FailClosedRedisService."
    );
    service = new FailClosedRedisService();
  } else {
    if (isProduction) {
      console.warn(
        "WARNING: Running on Vercel/Production with in-memory Redis adapter. Configure Upstash Redis for multi-region persistence."
      );
    }
    service = new InMemoryRedisService();
  }

  globalForRedis.redisService = service;
  return service;
}

export const redis = getRedisService();
export * from "./types";
