import { describe, expect, it } from "vitest";
import { normalizeNick, validateNick } from "@/domain/nick";

describe("normalizeNick", () => {
  it("recorta espacios y colapsa internos", () => {
    expect(normalizeNick("  Hincha   Hub ")).toBe("Hincha Hub");
  });
});

describe("validateNick", () => {
  it("acepta nick válido", () => {
    expect(validateNick("Golazo")).toEqual({ ok: true, nick: "Golazo" });
  });

  it("rechaza vacío", () => {
    expect(validateNick("   ")).toEqual({
      ok: false,
      reason: "El nick no puede estar vacío.",
    });
  });

  it("rechaza corto", () => {
    expect(validateNick("ab").ok).toBe(false);
  });

  it("rechaza largo", () => {
    expect(validateNick("abcdefghijklmnopq").ok).toBe(false);
  });

  it("acepta límites 3 y 16", () => {
    expect(validateNick("abc").ok).toBe(true);
    expect(validateNick("abcdefghijklmnop").ok).toBe(true);
  });
});
