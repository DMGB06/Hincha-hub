import { ApiError, fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { submitSolo } from "@/server/solo/service";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      sessionId?: string;
      answers?: Array<{
        itemId: string;
        choiceIndex?: number;
        choice?: "A" | "B";
      }>;
    };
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
