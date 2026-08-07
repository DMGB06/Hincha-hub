import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const requireGuestId = vi.fn(() => Promise.resolve(`guest-${guestCounter++}`));
const getDailyInfo = vi.fn().mockResolvedValue({ gameSlug: "trivia_speed" });

vi.mock("@/server/auth/guest", () => ({ requireGuestId }));
vi.mock("@/server/solo/service", () => ({ getDailyInfo }));

const { GET } = await import("@/app/api/solo/daily/route");

function getDaily() {
  return GET(new Request("http://localhost/api/solo/daily"));
}

describe("GET /api/solo/daily rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_DAILY_INFO default = 60/min.
    for (let i = 0; i < 60; i++) {
      const res = await getDaily();
      expect(res.status).toBe(200);
    }
    const blocked = await getDaily();
    expect(blocked.status).toBe(429);
  });
});
