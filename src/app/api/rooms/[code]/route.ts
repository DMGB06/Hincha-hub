import { fail, ok } from "@/lib/api";
import { getRoomPreview } from "@/server/mesa/service";

type Ctx = { params: Promise<{ code: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const { code } = await ctx.params;
    return ok(await getRoomPreview(code));
  } catch (e) {
    return fail(e);
  }
}
