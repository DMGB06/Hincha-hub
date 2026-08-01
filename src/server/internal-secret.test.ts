import { afterEach, describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import { assertInternalRequest, getInternalApiSecret } from "@/server/internal-secret";

const original = { ...process.env };

afterEach(() => {
  process.env.INTERNAL_API_SECRET = original.INTERNAL_API_SECRET;
  process.env.ROOM_TOKEN_SECRET = original.ROOM_TOKEN_SECRET;
});

describe("internal-secret", () => {
  it("prefiere INTERNAL_API_SECRET", () => {
    process.env.INTERNAL_API_SECRET = "internal-only";
    process.env.ROOM_TOKEN_SECRET = "room-only";
    expect(getInternalApiSecret()).toBe("internal-only");
  });

  it("rechaza header incorrecto", () => {
    process.env.INTERNAL_API_SECRET = "internal-only";
    const req = new Request("http://localhost/api/internal/mesa", {
      headers: { "x-hh-internal": "wrong" },
    });
    expect(() => assertInternalRequest(req)).toThrow(ApiError);
  });
});
