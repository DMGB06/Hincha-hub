import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const requireGuestId = vi.fn(() => Promise.resolve(`guest-${guestCounter++}`));
const startDaily = vi.fn().mockResolvedValue({ sessionId: "s1" });

vi.mock("@/server/auth/guest", () => ({ requireGuestId }));
vi.mock("@/server/solo/service", () => ({ startDaily }));

const { POST } = await import("@/app/api/solo/daily/start/route");

function postDailyStart() {
  return POST(new Request("http://localhost/api/solo/daily/start", { method: "POST" }));
}

describe("POST /api/solo/daily/start rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_DAILY_START default = 20/min.
    for (let i = 0; i < 20; i++) {
      const res = await postDailyStart();
      expect(res.status).toBe(200);
    }
    const blocked = await postDailyStart();
    expect(blocked.status).toBe(429);
  });
});
