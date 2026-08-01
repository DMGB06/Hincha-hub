import { fail, ok } from "@/lib/api";
import { listLeaderboard } from "@/server/profile/service";
import { enforceRateLimit } from "@/server/rate-limit";

type Context = { params: Promise<{ gameSlug: string }> };

export async function GET(req: Request, context: Context) {
  try {
    enforceRateLimit(req, "leaderboard");
    const { gameSlug } = await context.params;
    const limit = new URL(req.url).searchParams.get("limit");
    const res = ok(await listLeaderboard(gameSlug, limit));
    res.headers.set("Cache-Control", "private, max-age=30");
    return res;
  } catch (error) {
    return fail(error);
  }
}
