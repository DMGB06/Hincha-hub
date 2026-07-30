import { describe, expect, it } from "vitest";
import { ApiError, fail, ok } from "@/lib/api";

describe("api helpers", () => {
  it("ok envuelve data", async () => {
    const res = ok({ a: 1 });
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, data: { a: 1 } });
  });

  it("fail mapea ApiError", async () => {
    const res = fail(new ApiError("TOO_LATE", "Se acabó el tiempo.", 409));
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toEqual({
      ok: false,
      error: { code: "TOO_LATE", message: "Se acabó el tiempo." },
    });
  });

  it("fail genérico no filtra internos", async () => {
    const res = fail(new Error("boom"));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error.message).toContain("Algo salió mal");
  });
});
