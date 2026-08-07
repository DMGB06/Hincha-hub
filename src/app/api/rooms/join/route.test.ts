import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const getOrCreateGuestId = vi.fn(() =>
  Promise.resolve(`guest-${guestCounter++}`),
);
const joinRoom = vi.fn().mockResolvedValue({
  roomId: "r1",
  code: "GOL-AAAA",
  memberId: "m1",
  roomToken: "t",
  party: { host: "h", room: "GOL-AAAA" },
});

vi.mock("@/server/auth/guest", () => ({ getOrCreateGuestId }));
vi.mock("@/server/mesa/service", () => ({ joinRoom }));

const { POST } = await import("@/app/api/rooms/join/route");

function postJoin() {
  return POST(
    new Request("http://localhost/api/rooms/join", {
      method: "POST",
      body: JSON.stringify({ code: "GOL-AAAA", nick: "Test" }),
    }),
  );
}

describe("POST /api/rooms/join rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_ROOMS_JOIN default = 30/min.
    for (let i = 0; i < 30; i++) {
      const res = await postJoin();
      expect(res.status).toBe(200);
    }
    const blocked = await postJoin();
    expect(blocked.status).toBe(429);
  });
});
