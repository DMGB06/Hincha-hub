import { ApiError, fail, ok } from "@/lib/api";
import { validateNick } from "@/domain/nick";
import { getOrCreateGuestId } from "@/server/auth/guest";
import { enforceRateLimit } from "@/server/rate-limit";
import { readJsonLimited } from "@/server/request-body";
import { store } from "@/server/store";

export async function POST(req: Request) {
  try {
    enforceRateLimit(req, "guestSession");
    const body = await readJsonLimited<{ nick?: string }>(req);
    let nick: string | null = null;
    if (body.nick !== undefined) {
      const v = validateNick(body.nick);
      if (!v.ok) throw new ApiError("NICK_INVALID", v.reason, 400);
      nick = v.nick;
    }
    const guestId = await getOrCreateGuestId();
    const guest =
      body.nick !== undefined
        ? await store.upsertGuest(guestId, nick)
        : await store.upsertGuest(guestId);
    return ok({ guestId: guest.id, nick: guest.nick });
  } catch (e) {
    return fail(e);
  }
}
