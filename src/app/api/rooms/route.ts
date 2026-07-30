import { ApiError, fail, ok } from "@/lib/api";
import { getOrCreateGuestId } from "@/server/auth/guest";
import { createRoom } from "@/server/mesa/service";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { nick?: string };
    if (!body.nick) throw new ApiError("VALIDATION", "Falta el nick.", 400);
    const guestId = await getOrCreateGuestId();
    return ok(await createRoom(guestId, body.nick));
  } catch (e) {
    return fail(e);
  }
}
