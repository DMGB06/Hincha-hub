import { fail, ok } from "@/lib/api";
import { listCatalog } from "@/server/solo/service";

export async function GET() {
  try {
    return ok({ games: await listCatalog() });
  } catch (e) {
    return fail(e);
  }
}
