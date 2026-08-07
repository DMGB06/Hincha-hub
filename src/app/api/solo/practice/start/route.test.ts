import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const requireGuestId = vi.fn(() => Promise.resolve(`guest-${guestCounter++}`));
const startPractice = vi.fn().mockResolvedValue({ sessionId: "s1" });

vi.mock("@/server/auth/guest", () => ({ requireGuestId }));
vi.mock("@/server/solo/service", () => ({ startPractice }));

const { POST } = await import("@/app/api/solo/practice/start/route");

function postPracticeStart() {
  return POST(
    new Request("http://localhost/api/solo/practice/start", {
      method: "POST",
      body: JSON.stringify({ gameSlug: "trivia_speed" }),
    }),
  );
}

describe("POST /api/solo/practice/start rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_PRACTICE_START default = 60/min.
    for (let i = 0; i < 60; i++) {
      const res = await postPracticeStart();
      expect(res.status).toBe(200);
    }
    const blocked = await postPracticeStart();
    expect(blocked.status).toBe(429);
  });
});
