import { ApiError, fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { createProfile } from "@/server/profile/service";
import { enforceRateLimit } from "@/server/rate-limit";
import { MAX_AUTH_BODY_BYTES, readJsonLimited } from "@/server/request-body";

const ALLOWED_KEYS = new Set([
  "alias",
  "password",
  "avatarKey",
  "acceptLegal",
  "ageConfirmed",
]);

export async function POST(req: Request) {
  try {
    // Por IP, antes de mintear guest (ver rooms/route.ts). Esta ruta corre
    // scrypt por request: sin el límite acá es el vector de DoS más caro.
    enforceRateLimit(req, "profileCreate");
    const body = await readJsonLimited<unknown>(req, MAX_AUTH_BODY_BYTES);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiError("VALIDATION", "Datos de perfil no válidos.", 400);
    }
    const values = body as Record<string, unknown>;
    if (Object.keys(values).some((key) => !ALLOWED_KEYS.has(key))) {
      throw new ApiError(
        "VALIDATION",
        "El pedido contiene campos no permitidos.",
        400,
      );
    }
    if (
      typeof values.alias !== "string" ||
      typeof values.password !== "string" ||
      (values.avatarKey !== undefined &&
        values.avatarKey !== null &&
        typeof values.avatarKey !== "string") ||
      values.acceptLegal !== true ||
      values.ageConfirmed !== true
    ) {
      throw new ApiError(
        "NO_RECOVERY_NOT_ACCEPTED",
        "Debés aceptar Privacidad/Términos y confirmar la edad.",
        400,
      );
    }
    const guestId = await requireGuestId();
    return ok(
      await createProfile(guestId, {
        alias: values.alias,
        password: values.password,
        acceptLegal: true,
        ageConfirmed: true,
        ...(values.avatarKey !== undefined
          ? { avatarKey: values.avatarKey as string | null }
          : {}),
      }),
    );
  } catch (error) {
    return fail(error);
  }
}
