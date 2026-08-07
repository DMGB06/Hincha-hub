import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const requireGuestId = vi.fn(() => Promise.resolve(`guest-${guestCounter++}`));
const submitSolo = vi.fn().mockResolvedValue({ score: 0 });

vi.mock("@/server/auth/guest", () => ({ requireGuestId }));
vi.mock("@/server/solo/service", () => ({ submitSolo }));

const { POST } = await import("@/app/api/solo/submit/route");

function postSubmit() {
  return POST(
    new Request("http://localhost/api/solo/submit", {
      method: "POST",
      body: JSON.stringify({ sessionId: "s1", answers: [] }),
    }),
  );
}

describe("POST /api/solo/submit rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_SOLO_SUBMIT default = 30/min.
    for (let i = 0; i < 30; i++) {
      const res = await postSubmit();
      expect(res.status).toBe(200);
    }
    const blocked = await postSubmit();
    expect(blocked.status).toBe(429);
  });
});
