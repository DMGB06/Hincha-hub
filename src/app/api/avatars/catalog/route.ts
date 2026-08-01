import { fail, ok } from "@/lib/api";
import {
  itemUnlockStatus,
  type UnlockContext,
} from "@/domain/avatar";
import { getServerAvatarCatalog } from "@/server/avatar/catalog";
import { enforceRateLimit } from "@/server/rate-limit";

/**
 * Catálogo público AV4: items enabled + requisitos de unlock.
 * Las URLs de assets ya son públicas bajo /avatars/.
 */
export async function GET(req: Request) {
  try {
    enforceRateLimit(req, "avatarCatalog");
    const catalog = getServerAvatarCatalog();
    const guestCtx: UnlockContext = {
      level: 1,
      medalKeys: [],
      dailyStreak: 0,
    };

    return ok({
      schema: 1,
      viewBox: catalog.slots.viewBox,
      kits: catalog.kits,
      items: catalog.items
        .filter((item) => item.enabled)
        .map((item) => {
          const status = itemUnlockStatus(item, guestCtx);
          return {
            id: item.id,
            slot: item.slot,
            assets: item.assets,
            tags: item.tags ?? [],
            minLevel: item.minLevel ?? null,
            minDailyStreak: item.minDailyStreak ?? null,
            medalKey: item.medalKey ?? null,
            /** Hint for guests (level 1, sin medallas): si está locked por defecto. */
            lockedForNewPlayers: !status.unlocked,
            unlockHint: status.unlocked ? null : status.reason,
          };
        }),
    });
  } catch (error) {
    return fail(error);
  }
}
