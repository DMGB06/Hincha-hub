import { ApiError, fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { enforceRateLimit } from "@/server/rate-limit";
import { readJsonLimited } from "@/server/request-body";
import { startPractice } from "@/server/solo/service";

export async function POST(req: Request) {
  try {
    const body = await readJsonLimited<{
      gameSlug?: string;
      difficulty?: string;
    }>(req);
    if (!body.gameSlug) {
      throw new ApiError("VALIDATION", "Falta el juego.", 400);
    }
    const guestId = await requireGuestId();
    enforceRateLimit(req, "practiceStart", guestId);
    return ok(await startPractice(guestId, body.gameSlug, body.difficulty));
  } catch (e) {
    return fail(e);
  }
}
