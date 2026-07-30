import { ApiError, fail, ok } from "@/lib/api";
import { getOrCreateGuestId } from "@/server/auth/guest";
import { joinRoom } from "@/server/mesa/service";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { code?: string; nick?: string };
    if (!body.code || !body.nick) {
      throw new ApiError("VALIDATION", "Faltan código o nick.", 400);
    }
    const guestId = await getOrCreateGuestId();
    return ok(await joinRoom(guestId, body.code, body.nick));
  } catch (e) {
    return fail(e);
  }
}
