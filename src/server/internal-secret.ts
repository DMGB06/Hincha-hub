import { ApiError } from "@/lib/api";
import { logWarn } from "@/server/log";
import { secretsEqual } from "@/server/secrets-equal";
import { enforceRateLimit } from "@/server/rate-limit";

/**
 * Secret for PartyKit → Next `/api/internal/mesa`.
 * Prefer INTERNAL_API_SECRET; fall back to ROOM_TOKEN_SECRET only outside production.
 */
export function getInternalApiSecret(): string {
  const dedicated = process.env.INTERNAL_API_SECRET?.trim();
  if (dedicated) return dedicated;

  const fallback = process.env.ROOM_TOKEN_SECRET?.trim();
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Falta INTERNAL_API_SECRET en producción (no reutilizar ROOM_TOKEN_SECRET).",
    );
  }
  if (fallback) {
    logWarn(
      "auth",
      "INTERNAL_SECRET_FALLBACK",
      "usando ROOM_TOKEN_SECRET; configurá INTERNAL_API_SECRET",
    );
    return fallback;
  }
  throw new Error("Falta INTERNAL_API_SECRET o ROOM_TOKEN_SECRET.");
}

export function assertInternalRequest(req: Request): void {
  enforceRateLimit(req, "internalApi");
  let expected: string;
  try {
    expected = getInternalApiSecret();
  } catch {
    throw new ApiError("UNAUTHORIZED", "No autorizado.", 401);
  }
  const header = req.headers.get("x-hh-internal") ?? "";
  if (!header || !secretsEqual(header, expected)) {
    throw new ApiError("UNAUTHORIZED", "No autorizado.", 401);
  }
}
