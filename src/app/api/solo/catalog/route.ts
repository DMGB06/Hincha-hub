import { fail, ok } from "@/lib/api";
import { enforceRateLimit } from "@/server/rate-limit";
import { listCatalog } from "@/server/solo/service";

export async function GET(req: Request) {
  try {
    enforceRateLimit(req, "catalog");
    return ok({ games: await listCatalog() });
  } catch (e) {
    return fail(e);
  }
}
