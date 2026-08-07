import { ApiError, fail, ok } from "@/lib/api";
import { getOrCreateGuestId } from "@/server/auth/guest";
import { joinRoom } from "@/server/mesa/service";
import { enforceRateLimit } from "@/server/rate-limit";
import { readJsonLimited } from "@/server/request-body";

export async function POST(req: Request) {
  try {
    // Por IP, antes de mintear guest (ver rooms/route.ts).
    enforceRateLimit(req, "roomsJoin");
    const body = await readJsonLimited<{ code?: string; nick?: string }>(req);
    if (!body.code || !body.nick) {
      throw new ApiError("VALIDATION", "Faltan código o nick.", 400);
    }
    const guestId = await getOrCreateGuestId();
    return ok(await joinRoom(guestId, body.code, body.nick));
  } catch (e) {
    return fail(e);
  }
}
