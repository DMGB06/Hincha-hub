import { fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { enforceRateLimit } from "@/server/rate-limit";
import { getDailyInfo } from "@/server/solo/service";

export async function GET(req: Request) {
  try {
    const guestId = await requireGuestId();
    enforceRateLimit(req, "dailyInfo", guestId);
    return ok(await getDailyInfo(guestId));
  } catch (e) {
    return fail(e);
  }
}
