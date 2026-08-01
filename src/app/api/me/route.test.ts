import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";

const requireGuestId = vi.fn();
const clearGuestCookie = vi.fn();
const deleteMyProfile = vi.fn();

vi.mock("@/server/auth/guest", () => ({
  requireGuestId,
  clearGuestCookie,
}));

vi.mock("@/server/profile/service", () => ({
  deleteMyProfile,
  getMyProfile: vi.fn(),
  updateMyProfile: vi.fn(),
}));

vi.mock("@/server/profile/store", () => ({
  profileStore: {
    getProfileDetails: vi.fn(),
    getHistory: vi.fn(),
  },
}));

const { DELETE } = await import("@/app/api/me/route");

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