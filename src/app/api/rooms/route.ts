import { ApiError, fail, ok } from "@/lib/api";
import { getOrCreateGuestId } from "@/server/auth/guest";
import { createRoom } from "@/server/mesa/service";
import { enforceRateLimit } from "@/server/rate-limit";
import { readJsonLimited } from "@/server/request-body";

export async function POST(req: Request) {
  try {
    const body = await readJsonLimited<{ nick?: string }>(req);
    if (!body.nick) throw new ApiError("VALIDATION", "Falta el nick.", 400);
    const guestId = await getOrCreateGuestId();
    enforceRateLimit(req, "roomsCreate", guestId);
    return ok(await createRoom(guestId, body.nick));
  } catch (e) {
    return fail(e);
  }
}
