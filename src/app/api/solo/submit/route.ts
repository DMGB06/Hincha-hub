import { ApiError, fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { enforceRateLimit } from "@/server/rate-limit";
import { readJsonLimited } from "@/server/request-body";
import { submitSolo } from "@/server/solo/service";

export async function POST(req: Request) {
  try {
    // Por IP, antes de mintear guest (ver rooms/route.ts).
    enforceRateLimit(req, "soloSubmit");
    const body = await readJsonLimited<{
      sessionId?: string;
      answers?: Array<{
        itemId: string;
        choiceIndex?: number;
        choice?: "A" | "B";
        answerText?: string;
      }>;
    }>(req);
    if (!body.sessionId || !Array.isArray(body.answers)) {
      throw new ApiError("VALIDATION", "Datos incompletos.", 400);
    }
    const guestId = await requireGuestId();
    return ok(
      await submitSolo(guestId, {
        sessionId: body.sessionId,
        answers: body.answers,
      }),
    );
  } catch (e) {
    return fail(e);
  }
}
