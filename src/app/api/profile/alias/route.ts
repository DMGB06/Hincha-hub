import { ApiError, fail, ok } from "@/lib/api";
import { checkAliasAvailable } from "@/server/profile/service";
import { enforceRateLimit } from "@/server/rate-limit";

export async function GET(req: Request) {
  try {
    enforceRateLimit(req, "aliasCheck");
    const alias = new URL(req.url).searchParams.get("alias");
    if (alias === null || alias.trim() === "") {
      throw new ApiError("VALIDATION", "Falta el usuario a consultar.", 400);
    }
    return ok(await checkAliasAvailable(alias));
  } catch (error) {
    return fail(error);
  }
}
