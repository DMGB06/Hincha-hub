import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  decodeGuestCookie,
  encodeGuestCookie,
} from "@/server/auth/guest-cookie";

describe("guest cookie", () => {
  const id = "11111111-1111-4111-8111-111111111111";

  beforeEach(() => {
    process.env.GUEST_COOKIE_SECRET = "test-secret-for-unit-tests";
  });

  afterEach(() => {
    delete process.env.GUEST_COOKIE_SECRET;
  });

  it("firma y decodifica un UUID válido", () => {
    const token = encodeGuestCookie(id);
    expect(token).toContain(".");
    expect(decodeGuestCookie(token)).toBe(id);
  });

  it("rechaza firma alterada", () => {
    const token = encodeGuestCookie(id);
    expect(decodeGuestCookie(`${token}x`)).toBeNull();
  });

  it("rechaza vacío o mal formado", () => {
    expect(decodeGuestCookie(undefined)).toBeNull();
    expect(decodeGuestCookie("nope")).toBeNull();
    expect(decodeGuestCookie("not-a-uuid.abc")).toBeNull();
  });

  it("falla sin secreto", () => {
    delete process.env.GUEST_COOKIE_SECRET;
    expect(() => encodeGuestCookie(id)).toThrow(/GUEST_COOKIE_SECRET/);
  });
});
