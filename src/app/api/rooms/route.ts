import { ApiError, fail, ok } from "@/lib/api";
import { getOrCreateGuestId } from "@/server/auth/guest";
import { createRoom } from "@/server/mesa/service";
import { enforceRateLimit } from "@/server/rate-limit";
import { readJsonLimited } from "@/server/request-body";

export async function POST(req: Request) {
  try {
    // Por IP, antes de mintear guest: si limitáramos por guestId, alcanza
    // con no mandar la cookie para que cada request arranque una identidad
    // nueva y el contador nunca sume.
    enforceRateLimit(req, "roomsCreate");
    const body = await readJsonLimited<{ nick?: string }>(req);
    if (!body.nick) throw new ApiError("VALIDATION", "Falta el nick.", 400);
    const guestId = await getOrCreateGuestId();
    return ok(await createRoom(guestId, body.nick));
  } catch (e) {
    return fail(e);
  }
}
