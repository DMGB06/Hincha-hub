import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { resetRateLimitState } from "@/server/rate-limit";

const requireGuestId = vi.fn();
const clearGuestCookie = vi.fn();
const deleteMyProfile = vi.fn();
const getMyProfile = vi.fn();

vi.mock("@/server/auth/guest", () => ({
  requireGuestId,
  clearGuestCookie,
}));

vi.mock("@/server/profile/service", () => ({
  deleteMyProfile,
  getMyProfile,
  updateMyProfile: vi.fn(),
}));

vi.mock("@/server/profile/store", () => ({
  profileStore: {
    getProfileDetails: vi.fn(),
    getHistory: vi.fn(),
  },
}));

const { DELETE, GET } = await import("@/app/api/me/route");

describe("DELETE /api/me", () => {
  beforeEach(() => {
    requireGuestId.mockResolvedValue("guest-1");
    clearGuestCookie.mockResolvedValue(undefined);
    deleteMyProfile.mockResolvedValue({ deleted: true });
  });

  it("borra el perfil y limpia la cookie para poder reactivar", async () => {
    const response = await DELETE(
      new Request("http://localhost/api/me", { method: "DELETE" }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ok: true,
      data: { deleted: true },
    });
    expect(deleteMyProfile).toHaveBeenCalledWith("guest-1");
    expect(clearGuestCookie).toHaveBeenCalledOnce();
  });

  it("conserva la cookie si el borrado falla", async () => {
    deleteMyProfile.mockRejectedValue(
      new ApiError("PROFILE_NOT_FOUND", "No encontramos tu perfil.", 404),
    );

    const response = await DELETE(
      new Request("http://localhost/api/me", { method: "DELETE" }),
    );

    expect(response.status).toBe(404);
    expect(clearGuestCookie).not.toHaveBeenCalled();
  });
});

describe("GET /api/me rate limit", () => {
  let guestCounter = 0;

  beforeEach(() => {
    resetRateLimitState();
    guestCounter = 0;
    requireGuestId.mockImplementation(() =>
      Promise.resolve(`guest-${guestCounter++}`),
    );
    getMyProfile.mockResolvedValue({ alias: "Test" });
  });

  it("limita por IP aunque cada request mintee un guestId nuevo (sin cookie)", async () => {
    // RL_ME default = 60/min.
    for (let i = 0; i < 60; i++) {
      const response = await GET(new Request("http://localhost/api/me"));
      expect(response.status).toBe(200);
    }
    const blocked = await GET(new Request("http://localhost/api/me"));
    expect(blocked.status).toBe(429);
  });
});