import { ApiError, fail, ok } from "@/lib/api";
import { validateNick } from "@/domain/nick";
import { requireGuestId } from "@/server/auth/guest";
import { enforceRateLimit } from "@/server/rate-limit";
import { readJsonLimited } from "@/server/request-body";
import { store } from "@/server/store";

export async function PATCH(req: Request) {
  try {
    // Por IP, antes de mintear guest (ver rooms/route.ts).
    enforceRateLimit(req, "guestNick");
    const body = await readJsonLimited<{ nick?: string }>(req);
    const v = validateNick(body.nick ?? "");
    if (!v.ok) throw new ApiError("NICK_INVALID", v.reason, 400);
    const guestId = await requireGuestId();
    const guest = await store.upsertGuest(guestId, v.nick);
    return ok({ guestId: guest.id, nick: guest.nick });
  } catch (e) {
    return fail(e);
  }
}
