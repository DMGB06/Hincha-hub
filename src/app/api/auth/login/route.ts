import { ApiError, fail, ok } from "@/lib/api";
import { setGuestCookie } from "@/server/auth/guest";
import { loginProfile } from "@/server/profile/service";
import { enforceRateLimit } from "@/server/rate-limit";
import { MAX_AUTH_BODY_BYTES, readJsonLimited } from "@/server/request-body";

const ALLOWED_KEYS = new Set(["alias", "password"]);

export async function POST(req: Request) {
  try {
    enforceRateLimit(req, "authLogin");
    const body = await readJsonLimited<unknown>(req, MAX_AUTH_BODY_BYTES);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiError("VALIDATION", "Datos de acceso no válidos.", 400);
    }
    const values = body as Record<string, unknown>;
    if (
      Object.keys(values).some((key) => !ALLOWED_KEYS.has(key)) ||
      typeof values.alias !== "string" ||
      typeof values.password !== "string"
    ) {
      throw new ApiError("VALIDATION", "Datos de acceso no válidos.", 400);
    }
    const profile = await loginProfile({
      alias: values.alias,
      password: values.password,
    });
    await setGuestCookie(profile.guestId);
    return ok({
      id: profile.id,
      alias: profile.alias,
      xp: profile.xp,
      level: profile.level,
    });
  } catch (error) {
    return fail(error);
  }
}
