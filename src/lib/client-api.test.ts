import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ClientApiError, isClientApiError } from "@/lib/client-api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("client-api", () => {
  it("devuelve data cuando ok", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 200,
        json: async () => ({ ok: true, data: { alias: "Hincha" } }),
      }),
    );
    await expect(api<{ alias: string }>("/api/me")).resolves.toEqual({
      alias: "Hincha",
    });
  });

  it("preserva code y status en error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 404,
        json: async () => ({
          ok: false,
          error: { code: "PROFILE_NOT_FOUND", message: "No encontramos tu perfil." },
        }),
      }),
    );
    await expect(api("/api/me")).rejects.toMatchObject({
      name: "ClientApiError",
      code: "PROFILE_NOT_FOUND",
      status: 404,
      message: "No encontramos tu perfil.",
    });
  });

  it("isClientApiError detecta la clase", () => {
    const err = new ClientApiError("VALIDATION", "malo", 400);
    expect(isClientApiError(err)).toBe(true);
    expect(isClientApiError(new Error("x"))).toBe(false);
  });
});
