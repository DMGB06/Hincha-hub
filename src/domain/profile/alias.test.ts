import { describe, expect, it } from "vitest";
import {
  normalizeProfileAlias,
  validateProfileAlias,
} from "@/domain/profile/alias";

describe("profile alias", () => {
  it("normaliza espacios igual que los nicks existentes", () => {
    expect(normalizeProfileAlias("  La   12  ")).toBe("La 12");
  });

  it("acepta entre 3 y 16 caracteres", () => {
    expect(validateProfileAlias("abc")).toEqual({ ok: true, alias: "abc" });
    expect(validateProfileAlias("abcdefghijklmnop").ok).toBe(true);
  });

  it("rechaza vacío y longitudes fuera del rango", () => {
    expect(validateProfileAlias("  ").ok).toBe(false);
    expect(validateProfileAlias("ab").ok).toBe(false);
    expect(validateProfileAlias("abcdefghijklmnopq").ok).toBe(false);
  });
});
