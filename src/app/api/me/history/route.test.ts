import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const requireGuestId = vi.fn(() => Promise.resolve(`guest-${guestCounter++}`));
const getMyHistory = vi.fn().mockResolvedValue([]);

vi.mock("@/server/auth/guest", () => ({ requireGuestId }));
vi.mock("@/server/profile/service", () => ({ getMyHistory }));

const { GET } = await import("@/app/api/me/history/route");

function getHistory() {
  return GET(new Request("http://localhost/api/me/history"));
}

describe("GET /api/me/history rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_ME_HISTORY default = 30/min.
    for (let i = 0; i < 30; i++) {
      const res = await getHistory();
      expect(res.status).toBe(200);
    }
    const blocked = await getHistory();
    expect(blocked.status).toBe(429);
  });
});
