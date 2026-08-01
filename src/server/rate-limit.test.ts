import { afterEach, describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import {
  clientIp,
  consumeRateLimit,
  resetRateLimitState,
} from "@/server/rate-limit";

afterEach(() => {
  resetRateLimitState();
});

describe("rate-limit", () => {
  it("permite hasta el límite y luego RATE_LIMITED", () => {
    const base = { key: "test", limit: 3, windowMs: 60_000, now: 1_000 };
    expect(consumeRateLimit("a", base).remaining).toBe(2);
    expect(consumeRateLimit("a", base).remaining).toBe(1);
    expect(consumeRateLimit("a", base).remaining).toBe(0);
    expect(() => consumeRateLimit("a", base)).toThrow(ApiError);
    try {
      consumeRateLimit("a", base);
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).code).toBe("RATE_LIMITED");
      expect((error as ApiError).status).toBe(429);
    }
  });

  it("aisla identidades y reinicia ventana", () => {
    const opts = { key: "test", limit: 1, windowMs: 100, now: 0 };
    consumeRateLimit("ip1", opts);
    expect(() => consumeRateLimit("ip1", opts)).toThrow(/Demasiados/);
    expect(consumeRateLimit("ip2", opts).remaining).toBe(0);

    const nextWindow = { ...opts, now: 150 };
    expect(consumeRateLimit("ip1", nextWindow).remaining).toBe(0);
  });

  it("lee IP de x-forwarded-for", () => {
    const req = new Request("http://localhost/api", {
      headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" },
    });
    expect(clientIp(req)).toBe("1.2.3.4");
  });
});
