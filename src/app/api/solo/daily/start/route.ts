import { fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { enforceRateLimit } from "@/server/rate-limit";
import { startDaily } from "@/server/solo/service";

export async function POST(req: Request) {
  try {
    enforceRateLimit(req, "dailyStart");
    const guestId = await requireGuestId();
    return ok(await startDaily(guestId));
  } catch (e) {
    return fail(e);
  }
}
