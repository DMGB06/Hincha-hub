import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const getOrCreateGuestId = vi.fn(() =>
  Promise.resolve(`guest-${guestCounter++}`),
);
const createRoom = vi.fn().mockResolvedValue({
  roomId: "r1",
  code: "GOL-AAAA",
  memberId: "m1",
  roomToken: "t",
  party: { host: "h", room: "GOL-AAAA" },
});

vi.mock("@/server/auth/guest", () => ({ getOrCreateGuestId }));
vi.mock("@/server/mesa/service", () => ({ createRoom }));

const { POST } = await import("@/app/api/rooms/route");

function postRoom() {
  return POST(
    new Request("http://localhost/api/rooms", {
      method: "POST",
      body: JSON.stringify({ nick: "Test" }),
    }),
  );
}

describe("POST /api/rooms rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_ROOMS_CREATE default = 10/min. Cada llamada acá simula un cliente
    // que nunca manda la cookie de guest, así que getOrCreateGuestId le
    // arma una identidad nueva cada vez.
    for (let i = 0; i < 10; i++) {
      const res = await postRoom();
      expect(res.status).toBe(200);
    }
    const blocked = await postRoom();
    expect(blocked.status).toBe(429);
  });
});
