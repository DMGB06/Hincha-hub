import { ApiError, fail, ok } from "@/lib/api";
import { validateNick } from "@/domain/nick";
import { getOrCreateGuestId } from "@/server/auth/guest";
import { store } from "@/server/store";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { nick?: string };
    let nick: string | null = null;
    if (body.nick !== undefined) {
      const v = validateNick(body.nick);
      if (!v.ok) throw new ApiError("NICK_INVALID", v.reason, 400);
      nick = v.nick;
    }
    const guestId = await getOrCreateGuestId();
    const guest = await store.upsertGuest(guestId, nick);
    return ok({ guestId: guest.id, nick: guest.nick });
  } catch (e) {
    return fail(e);
  }
}
