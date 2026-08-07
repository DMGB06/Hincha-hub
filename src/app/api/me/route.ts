import { ApiError, fail, ok } from "@/lib/api";
import { clearGuestCookie, requireGuestId } from "@/server/auth/guest";
import {
  deleteMyProfile,
  getMyProfile,
  updateMyProfile,
} from "@/server/profile/service";
import { profileStore } from "@/server/profile/store";
import { enforceRateLimit } from "@/server/rate-limit";
import { MAX_AUTH_BODY_BYTES, readJsonLimited } from "@/server/request-body";

const PATCH_KEYS = new Set(["alias", "avatarKey", "avatarLook"]);

export async function GET(req: Request) {
  try {
    // Por IP, antes de mintear guest (ver rooms/route.ts).
    enforceRateLimit(req, "me");
    const guestId = await requireGuestId();
    const includeHistory =
      new URL(req.url).searchParams.get("include") === "history";
    if (!includeHistory) {
      return ok(await getMyProfile(guestId));
    }
    const [profile, history] = await Promise.all([
      profileStore.getProfileDetails(guestId),
      profileStore.getHistory(guestId, 20),
    ]);
    if (!profile) {
      throw new ApiError("PROFILE_NOT_FOUND", "No encontramos tu perfil.", 404);
    }
    return ok({ ...profile, history });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(req: Request) {
  try {
    enforceRateLimit(req, "me");
    const guestId = await requireGuestId();
    const body = await readJsonLimited<unknown>(req, MAX_AUTH_BODY_BYTES);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiError("VALIDATION", "Datos de perfil no válidos.", 400);
    }
    const values = body as Record<string, unknown>;
    if (
      Object.keys(values).some((key) => !PATCH_KEYS.has(key)) ||
      (values.alias !== undefined && typeof values.alias !== "string") ||
      (values.avatarKey !== undefined &&
        values.avatarKey !== null &&
        typeof values.avatarKey !== "string") ||
      (values.avatarLook !== undefined &&
        values.avatarLook !== null &&
        (typeof values.avatarLook !== "object" ||
          Array.isArray(values.avatarLook)))
    ) {
      throw new ApiError("VALIDATION", "Datos de perfil no válidos.", 400);
    }
    return ok(
      await updateMyProfile(guestId, {
        ...(values.alias !== undefined
          ? { alias: values.alias as string }
          : {}),
        ...(values.avatarKey !== undefined
          ? { avatarKey: values.avatarKey as string | null }
          : {}),
        ...(values.avatarLook !== undefined
          ? { avatarLook: values.avatarLook }
          : {}),
      }),
    );
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(req: Request) {
  try {
    enforceRateLimit(req, "me");
    const guestId = await requireGuestId();
    const result = await deleteMyProfile(guestId);
    await clearGuestCookie();
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}
