import { fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { getDailyInfo } from "@/server/solo/service";

export async function GET() {
  try {
    const guestId = await requireGuestId();
    return ok(await getDailyInfo(guestId));
  } catch (e) {
    return fail(e);
  }
}
