import type { AvatarCatalog, AvatarCatalogItem, AvatarLook, AvatarLookValidation } from "./types";
import { parseAvatarLook } from "./schema";

export type UnlockContext = {
  level: number;
  medalKeys: readonly string[];
  dailyStreak: number;
};

export type ItemUnlockStatus =
  | { unlocked: true }
  | { unlocked: false; reason: string };

/** ¿El jugador puede equipar este ítem? */
export function itemUnlockStatus(
  item: AvatarCatalogItem,
  ctx: UnlockContext,
): ItemUnlockStatus {
  if (!item.enabled) {
    return { unlocked: false, reason: "Este ítem no está disponible." };
  }
  if (item.minLevel != null && ctx.level < item.minLevel) {
    return {
      unlocked: false,
      reason: `Desbloqueá al nivel ${item.minLevel}.`,
    };
  }
  if (item.minDailyStreak != null && ctx.dailyStreak < item.minDailyStreak) {
    return {
      unlocked: false,
      reason: `Necesitás racha daily de ${item.minDailyStreak}.`,
    };
  }
  if (item.medalKey && !ctx.medalKeys.includes(item.medalKey)) {
    return {
      unlocked: false,
      reason: `Requiere la medalla ${item.medalKey}.`,
    };
  }
  return { unlocked: true };
}

function checkId(
  catalog: AvatarCatalog,
  id: string,
  ctx: UnlockContext,
): string | null {
  const item = catalog.items.find((entry) => entry.id === id);
  if (!item || !item.enabled) {
    return `El ítem "${id}" no está disponible.`;
  }
  const status = itemUnlockStatus(item, ctx);
  return status.unlocked ? null : status.reason;
}

/** Valida forma + catálogo + unlocks del jugador. */
export function validateAvatarLookForPlayer(
  raw: unknown,
  catalog: AvatarCatalog,
  ctx: UnlockContext,
): AvatarLookValidation {
  const parsed = parseAvatarLook(raw);
  if (!parsed.ok) return parsed;
  const { look } = parsed;

  const ids: string[] = [
    look.hair.id,
    look.eyes.id,
    look.brows.id,
    look.expression.id,
    look.kit.jerseyId,
    look.kit.shortsId,
    look.kit.socksId,
    look.kit.shoesId,
    look.ball.id,
    ...look.accessories
      .map((a) => a.id)
      .filter((id): id is string => typeof id === "string"),
  ];

  for (const id of ids) {
    const err = checkId(catalog, id, ctx);
    if (err) return { ok: false, reason: err };
  }

  if (look.kit.crestId) {
    return {
      ok: false,
      reason: "Los escudos no están disponibles todavía.",
    };
  }
  if (look.kit.sponsorId) {
    return {
      ok: false,
      reason: "Los sponsors no están disponibles todavía.",
    };
  }

  return { ok: true, look };
}

export function summarizeAvatarLook(look: AvatarLook): {
  hairId: string;
  kitPrimary: string;
  number: number | null;
} {
  return {
    hairId: look.hair.id,
    kitPrimary: look.kit.primary,
    number: look.kit.number,
  };
}
