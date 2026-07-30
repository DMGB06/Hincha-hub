import { ApiError, fail, ok } from "@/lib/api";
import { validateNick } from "@/domain/nick";
import { requireGuestId } from "@/server/auth/guest";
import { store } from "@/server/store";

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as { nick?: string };
    const v = validateNick(body.nick ?? "");
    if (!v.ok) throw new ApiError("NICK_INVALID", v.reason, 400);
    const guestId = await requireGuestId();
    const guest = await store.upsertGuest(guestId, v.nick);
    return ok({ guestId: guest.id, nick: guest.nick });
  } catch (e) {
    return fail(e); 
  }
}
