import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const requireGuestId = vi.fn(() => Promise.resolve(`guest-${guestCounter++}`));
const upsertGuest = vi.fn((id: string, nick?: string) =>
  Promise.resolve({ id, nick: nick ?? "Test" }),
);

vi.mock("@/server/auth/guest", () => ({ requireGuestId }));
vi.mock("@/server/store", () => ({ store: { upsertGuest } }));

const { PATCH } = await import("@/app/api/guest/nick/route");

function patchNick() {
  return PATCH(
    new Request("http://localhost/api/guest/nick", {
      method: "PATCH",
      body: JSON.stringify({ nick: "Test" }),
    }),
  );
}

describe("PATCH /api/guest/nick rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_GUEST_NICK default = 20/min.
    for (let i = 0; i < 20; i++) {
      const res = await patchNick();
      expect(res.status).toBe(200);
    }
    const blocked = await patchNick();
    expect(blocked.status).toBe(429);
  });
});
