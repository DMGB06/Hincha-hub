/**
 * Security headers for Next.js `headers()` config.
 * CSP must allow PartyKit WebSocket + same-origin API.
 */

export function partykitOrigins(
  hostRaw = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? "127.0.0.1:1999",
): string[] {
  const host = hostRaw.replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!host) return [];
  return [
    `http://${host}`,
    `https://${host}`,
    `ws://${host}`,
    `wss://${host}`,
  ];
}

export function buildContentSecurityPolicy(options?: {
  partyHost?: string;
  isDev?: boolean;
}): string {
  const isDev =
    options?.isDev ?? process.env.NODE_ENV !== "production";
  const connect = ["'self'", ...partykitOrigins(options?.partyHost)];

  // Next + Turbopack need unsafe-inline/eval in practice for app bootstrap.
  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connect.join(" ")}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}

export function securityHeaderList(options?: {
  partyHost?: string;
  isProd?: boolean;
}): Array<{ key: string; value: string }> {
  const isProd =
    options?.isProd ?? process.env.NODE_ENV === "production";
  const headers: Array<{ key: string; value: string }> = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=()",
    },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    {
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy({
        partyHost: options?.partyHost,
        isDev: !isProd,
      }),
    },
  ];
  if (isProd) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    });
  }
  return headers;
}
