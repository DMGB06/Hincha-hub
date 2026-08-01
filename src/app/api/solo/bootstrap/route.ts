import { ApiError, fail, ok } from "@/lib/api";
import { validateNick } from "@/domain/nick";
import { getOrCreateGuestId } from "@/server/auth/guest";
import { profileStore } from "@/server/profile/store";
import { enforceRateLimit } from "@/server/rate-limit";
import { readJsonLimited } from "@/server/request-body";
import { getDailyInfo, listCatalog } from "@/server/solo/service";
import { store } from "@/server/store";

/** Una sola ida/vuelta: guest + catálogo + daily (antes eran 3 requests). */
export async function POST(req: Request) {
  try {
    enforceRateLimit(req, "bootstrap");
    const body = await readJsonLimited<{ nick?: string }>(req);
    let nick: string | null | undefined = undefined;
    if (body.nick !== undefined) {
      const v = validateNick(body.nick);
      if (!v.ok) throw new ApiError("NICK_INVALID", v.reason, 400);
      nick = v.nick;
    }
    const guestId = await getOrCreateGuestId();

    const resolveGuest = async () => {
      if (nick !== undefined) return store.upsertGuest(guestId, nick);

      const existing = await store.getGuest(guestId);
      if (existing?.nick) return existing;

      // Si ya tiene cuenta, el alias del perfil es el nombre de juego.
      const profile = await profileStore.getProfileByGuestId(guestId);
      if (profile?.alias) {
        return store.upsertGuest(guestId, profile.alias);
      }

      if (existing) return existing;
      return store.upsertGuest(guestId);
    };

    const [guest, games, daily] = await Promise.all([
      resolveGuest(),
      listCatalog(),
      getDailyInfo(guestId),
    ]);
    return ok({
      guest: { guestId: guest.id, nick: guest.nick },
      games,
      daily,
    });
  } catch (error) {
    return fail(error);
  }
}
