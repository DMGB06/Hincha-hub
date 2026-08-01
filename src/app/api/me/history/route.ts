import { fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { getMyHistory } from "@/server/profile/service";
import { enforceRateLimit } from "@/server/rate-limit";

export async function GET(req: Request) {
  try {
    const guestId = await requireGuestId();
    enforceRateLimit(req, "meHistory", guestId);
    const limit = new URL(req.url).searchParams.get("limit");
    return ok(await getMyHistory(guestId, limit));
  } catch (error) {
    return fail(error);
  }
}
