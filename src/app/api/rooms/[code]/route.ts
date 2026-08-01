import { fail, ok } from "@/lib/api";
import { getRoomPreview } from "@/server/mesa/service";
import { enforceRateLimit } from "@/server/rate-limit";

type Ctx = { params: Promise<{ code: string }> };

export async function GET(req: Request, ctx: Ctx) {
  try {
    enforceRateLimit(req, "roomsPreview");
    const { code } = await ctx.params;
    return ok(await getRoomPreview(code));
  } catch (e) {
    return fail(e);
  }
}
