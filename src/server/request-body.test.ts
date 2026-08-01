import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import { MAX_JSON_BODY_BYTES, readJsonLimited } from "@/server/request-body";
import { secretsEqual } from "@/server/secrets-equal";

describe("readJsonLimited", () => {
  it("parsea JSON pequeño", async () => {
    const req = new Request("http://localhost/api", {
      method: "POST",
      body: JSON.stringify({ a: 1 }),
      headers: { "content-type": "application/json" },
    });
    await expect(readJsonLimited<{ a: number }>(req)).resolves.toEqual({
      a: 1,
    });
  });

  it("rechaza Content-Length excesivo", async () => {
    const req = new Request("http://localhost/api", {
      method: "POST",
      body: "{}",
      headers: {
        "content-type": "application/json",
        "content-length": String(MAX_JSON_BODY_BYTES + 1),
      },
    });
    await expect(readJsonLimited(req)).rejects.toBeInstanceOf(ApiError);
  });

  it("rechaza buffer real excesivo", async () => {
    const huge = "x".repeat(MAX_JSON_BODY_BYTES + 10);
    const req = new Request("http://localhost/api", {
      method: "POST",
      body: JSON.stringify({ alias: huge }),
      headers: { "content-type": "application/json" },
    });
    await expect(readJsonLimited(req, 1024)).rejects.toMatchObject({
      status: 413,
      code: "VALIDATION",
    });
  });
});

describe("secretsEqual", () => {
  it("compara iguales y distintos", () => {
    expect(secretsEqual("abc", "abc")).toBe(true);
    expect(secretsEqual("abc", "abd")).toBe(false);
    expect(secretsEqual("abc", "abcd")).toBe(false);
  });
});
