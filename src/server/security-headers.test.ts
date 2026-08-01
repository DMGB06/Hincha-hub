import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  partykitOrigins,
  securityHeaderList,
} from "@/server/security-headers";

describe("security-headers", () => {
  it("incluye orígenes PartyKit en connect-src", () => {
    const csp = buildContentSecurityPolicy({
      partyHost: "127.0.0.1:1999",
      isDev: true,
    });
    expect(csp).toContain("connect-src");
    expect(csp).toContain("ws://127.0.0.1:1999");
    expect(csp).toContain("wss://127.0.0.1:1999");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(partykitOrigins("https://demo.partykit.dev")).toContain(
      "wss://demo.partykit.dev",
    );
  });

  it("agrega HSTS solo en producción", () => {
    const prod = securityHeaderList({ isProd: true });
    const dev = securityHeaderList({ isProd: false });
    expect(prod.some((h) => h.key === "Strict-Transport-Security")).toBe(
      true,
    );
    expect(dev.some((h) => h.key === "Strict-Transport-Security")).toBe(
      false,
    );
    expect(prod.some((h) => h.key === "Content-Security-Policy")).toBe(true);
  });
});
