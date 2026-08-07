import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitState } from "@/server/rate-limit";

let guestCounter = 0;
const requireGuestId = vi.fn(() => Promise.resolve(`guest-${guestCounter++}`));
const createProfile = vi.fn().mockResolvedValue({ alias: "Test" });

vi.mock("@/server/auth/guest", () => ({ requireGuestId }));
vi.mock("@/server/profile/service", () => ({ createProfile }));

const { POST } = await import("@/app/api/profile/route");

function postProfile() {
  return POST(
    new Request("http://localhost/api/profile", {
      method: "POST",
      body: JSON.stringify({
        alias: "Test",
        password: "Aa1!aaaa",
        acceptLegal: true,
        ageConfirmed: true,
      }),
    }),
  );
}

describe("POST /api/profile rate limit", () => {
  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
  });
  afterEach(() => {
    resetRateLimitState();
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_PROFILE_CREATE default = 5/min. Cada llamada de creación de
    // cuenta corre scrypt: sin este límite es un vector de DoS barato.
    for (let i = 0; i < 5; i++) {
      const res = await postProfile();
      expect(res.status).toBe(200);
    }
    const blocked = await postProfile();
    expect(blocked.status).toBe(429);
  });
});
