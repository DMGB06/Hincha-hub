import { ApiError, fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { startPractice } from "@/server/solo/service";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { gameSlug?: string };
    if (!body.gameSlug) {
      throw new ApiError("VALIDATION", "Falta el juego.", 400);
    }
    const guestId = await requireGuestId();
    return ok(await startPractice(guestId, body.gameSlug));
  } catch (e) {
    return fail(e);
  }
}
