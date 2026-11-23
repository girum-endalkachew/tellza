import type { IRedisService, RateLimitResult } from "./types";

/**
 * Upstash Serverless REST Redis Adapter.
 */
export class UpstashRedisService implements IRedisService {
  private url: string;
  private token: string;

  constructor(url: string, token: string) {
    this.url = url.replace(/\/$/, "");
    this.token = token;
  }

  private async request(command: string[]): Promise<unknown> {
    const res = await fetch(`${this.url}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
    });

    if (!res.ok) {
      throw new Error(`Upstash request failed: ${res.status} ${res.statusText}`);
    }

    const data = await res.json();
    return data.result;
  }

  async get(key: string): Promise<string | null> {
    const res = (await this.request(["GET", key])) as string | null;
    return res;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.request(["SET", key, value, "EX", ttlSeconds.toString()]);
    } else {
      await this.request(["SET", key, value]);
    }
  }

  async del(key: string): Promise<number> {
    const res = (await this.request(["DEL", key])) as number;
    return res;
  }

  async consumeChallenge(nonce: string, expectedSpaceId: string): Promise<boolean> {
    // Atomic Lua script over Upstash EVAL
    const luaScript = `
      local val = redis.call('get', KEYS[1])
      if val == ARGV[1] then
        redis.call('del', KEYS[1])
        return 1
      else
        return 0
      end
    `;
    const res = (await this.request([
      "EVAL",
      luaScript,
      "1",
      `challenge:${nonce}`,
      expectedSpaceId,
    ])) as number;
    return res === 1;
  }

  async checkRateLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<RateLimitResult> {
    const rateKey = `ratelimit:${key}`;
    const pipelineRes = (await fetch(`${this.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", rateKey],
        ["TTL", rateKey],
      ]),
    }).then((r) => r.json())) as Array<{ result: unknown }>;

    const current = (pipelineRes?.[0]?.result as number) || 1;
    let ttl = (pipelineRes?.[1]?.result as number) || -1;

    if (ttl === -1) {
      await this.request(["EXPIRE", rateKey, windowSeconds.toString()]);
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
