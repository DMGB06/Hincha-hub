import { fail, ok } from "@/lib/api";
import { requireGuestId } from "@/server/auth/guest";
import { startDaily } from "@/server/solo/service";

export async function POST() {
  try {
    const guestId = await requireGuestId();
    return ok(await startDaily(guestId));
  } catch (e) {
    return fail(e);
  }
}
