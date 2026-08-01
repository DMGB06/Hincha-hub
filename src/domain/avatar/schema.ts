import { cloneDefaultAvatarLook } from "./defaults";
import type {
  AvatarAccessorySlot,
  AvatarCatalog,
  AvatarLook,
  AvatarLookValidation,
  AvatarPoseId,
} from "./types";

const HEX_COLOR = /^#([0-9A-Fa-f]{6})$/;
const ITEM_ID = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const ACCESSORY_SLOTS: readonly AvatarAccessorySlot[] = [
  "glasses",
  "hat",
  "headband",
  "earrings",
  "wrists",
  "gloves",
] as const;
const POSES: readonly AvatarPoseId[] = ["front_idle_ball_side"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireHex(value: unknown, label: string): string | null {
  if (typeof value !== "string" || !HEX_COLOR.test(value)) {
    return `${label} debe ser un color #RRGGBB.`;
  }
  return null;
}

function requireItemId(value: unknown, label: string): string | null {
  if (typeof value !== "string" || !ITEM_ID.test(value)) {
    return `${label} no es un id de ítem válido.`;
  }
  return null;
}

function requireNullableItemId(
  value: unknown,
  label: string,
): string | null {
  if (value === null) return null;
  return requireItemId(value, label);
}

/**
 * Valida forma + tipos del look (sin cruzar contra catálogo de assets).
 * Usar `validateAvatarLookAgainstCatalog` cuando haya items cargados.
 */
export function parseAvatarLook(raw: unknown): AvatarLookValidation {
  if (!isRecord(raw)) {
    return { ok: false, reason: "El look del avatar no es válido." };
  }
  if (raw.schema !== 1) {
    return { ok: false, reason: "Versión de schema de avatar no soportada." };
  }
  if (
    typeof raw.pose !== "string" ||
    !POSES.includes(raw.pose as AvatarPoseId)
  ) {
    return { ok: false, reason: "La pose del avatar no es válida." };
  }
  if (!isRecord(raw.skin)) {
    return { ok: false, reason: "Falta el tono de piel." };
  }
  const skinErr = requireHex(raw.skin.tone, "El tono de piel");
  if (skinErr) return { ok: false, reason: skinErr };

  if (!isRecord(raw.hair)) {
    return { ok: false, reason: "Falta el cabello." };
  }
  const hairIdErr = requireItemId(raw.hair.id, "El cabello");
  if (hairIdErr) return { ok: false, reason: hairIdErr };
  const hairColorErr = requireHex(raw.hair.color, "El color de cabello");
  if (hairColorErr) return { ok: false, reason: hairColorErr };

  if (!isRecord(raw.eyes)) {
    return { ok: false, reason: "Faltan los ojos." };
  }
  const eyesErr = requireItemId(raw.eyes.id, "Los ojos");
  if (eyesErr) return { ok: false, reason: eyesErr };

  if (!isRecord(raw.brows)) {
    return { ok: false, reason: "Faltan las cejas." };
  }
  const browsErr = requireItemId(raw.brows.id, "Las cejas");
  if (browsErr) return { ok: false, reason: browsErr };

  if (!isRecord(raw.expression)) {
    return { ok: false, reason: "Falta la expresión." };
  }
  const exprErr = requireItemId(raw.expression.id, "La expresión");
  if (exprErr) return { ok: false, reason: exprErr };

  if (!isRecord(raw.kit)) {
    return { ok: false, reason: "Falta el kit." };
  }
  for (const key of [
    "jerseyId",
    "shortsId",
    "socksId",
    "shoesId",
  ] as const) {
    const err = requireItemId(raw.kit[key], `Kit.${key}`);
    if (err) return { ok: false, reason: err };
  }
  for (const key of ["primary", "secondary", "trim"] as const) {
    const err = requireHex(raw.kit[key], `Kit.${key}`);
    if (err) return { ok: false, reason: err };
  }
  if (
    raw.kit.number !== null &&
    (typeof raw.kit.number !== "number" ||
      !Number.isInteger(raw.kit.number) ||
      raw.kit.number < 0 ||
      raw.kit.number > 99)
  ) {
    return { ok: false, reason: "El número del kit debe ser 0–99 o null." };
  }
  const crestErr = requireNullableItemId(raw.kit.crestId, "El escudo");
  if (crestErr) return { ok: false, reason: crestErr };
  const sponsorErr = requireNullableItemId(raw.kit.sponsorId, "El sponsor");
  if (sponsorErr) return { ok: false, reason: sponsorErr };

  if (!isRecord(raw.ball)) {
    return { ok: false, reason: "Falta el balón." };
  }
  const ballIdErr = requireItemId(raw.ball.id, "El balón");
  if (ballIdErr) return { ok: false, reason: ballIdErr };
  const ballP = requireHex(raw.ball.primary, "El color primario del balón");
  if (ballP) return { ok: false, reason: ballP };
  const ballS = requireHex(raw.ball.secondary, "El color secundario del balón");
  if (ballS) return { ok: false, reason: ballS };

  if (!Array.isArray(raw.accessories)) {
    return { ok: false, reason: "Los accesorios deben ser una lista." };
  }
  if (raw.accessories.length > 16) {
    return { ok: false, reason: "Demasiados accesorios." };
  }

  const accessories: AvatarLook["accessories"] = [];
  for (const entry of raw.accessories) {
    if (!isRecord(entry)) {
      return { ok: false, reason: "Accesorio inválido." };
    }
    if (
      typeof entry.slot !== "string" ||
      !ACCESSORY_SLOTS.includes(entry.slot as AvatarAccessorySlot)
    ) {
      return { ok: false, reason: "Slot de accesorio desconocido." };
    }
    if (entry.id !== null) {
      const idErr = requireItemId(entry.id, "El accesorio");
      if (idErr) return { ok: false, reason: idErr };
    }
    if (entry.color !== undefined) {
      const cErr = requireHex(entry.color, "El color del accesorio");
      if (cErr) return { ok: false, reason: cErr };
    }
    accessories.push({
      slot: entry.slot as AvatarAccessorySlot,
      id: entry.id as string | null,
      ...(entry.color !== undefined ? { color: entry.color as string } : {}),
    });
  }

  const look: AvatarLook = {
    schema: 1,
    pose: raw.pose as AvatarPoseId,
    skin: { tone: (raw.skin.tone as string).toUpperCase() },
    hair: {
      id: raw.hair.id as string,
      color: (raw.hair.color as string).toUpperCase(),
    },
    eyes: { id: raw.eyes.id as string },
    brows: { id: raw.brows.id as string },
    expression: { id: raw.expression.id as string },
    kit: {
      jerseyId: raw.kit.jerseyId as string,
      shortsId: raw.kit.shortsId as string,
      socksId: raw.kit.socksId as string,
      shoesId: raw.kit.shoesId as string,
      primary: (raw.kit.primary as string).toUpperCase(),
      secondary: (raw.kit.secondary as string).toUpperCase(),
      trim: (raw.kit.trim as string).toUpperCase(),
      number: raw.kit.number as number | null,
      crestId: raw.kit.crestId as string | null,
      sponsorId: raw.kit.sponsorId as string | null,
    },
    ball: {
      id: raw.ball.id as string,
      primary: (raw.ball.primary as string).toUpperCase(),
      secondary: (raw.ball.secondary as string).toUpperCase(),
    },
    accessories,
  };

  return { ok: true, look };
}

function findEnabledItem(
  catalog: AvatarCatalog,
  id: string,
  expectedSlot: string,
): string | null {
  const item = catalog.items.find((entry) => entry.id === id);
  if (!item || !item.enabled) {
    return `El ítem "${id}" no está disponible.`;
  }
  if (item.slot !== expectedSlot) {
    return `El ítem "${id}" no pertenece al slot ${expectedSlot}.`;
  }
  return null;
}

/** Valida forma + que los IDs existan y estén enabled en el catálogo. */
export function validateAvatarLookAgainstCatalog(
  raw: unknown,
  catalog: AvatarCatalog,
): AvatarLookValidation {
  const parsed = parseAvatarLook(raw);
  if (!parsed.ok) return parsed;
  const { look } = parsed;

  const checks: Array<[string, string]> = [
    [look.hair.id, "hair"],
    [look.eyes.id, "eyes"],
    [look.brows.id, "brows"],
    [look.expression.id, "mouth"],
    [look.kit.jerseyId, "jersey"],
    [look.kit.shortsId, "shorts"],
    [look.kit.socksId, "socks"],
    [look.kit.shoesId, "shoes"],
    [look.ball.id, "ball"],
  ];
  for (const [id, slot] of checks) {
    const err = findEnabledItem(catalog, id, slot);
    if (err) return { ok: false, reason: err };
  }

  for (const accessory of look.accessories) {
    if (accessory.id === null) continue;
    const err = findEnabledItem(catalog, accessory.id, accessory.slot);
    if (err) return { ok: false, reason: err };
  }

  if (look.kit.crestId) {
    const crest = catalog.items.find((i) => i.id === look.kit.crestId);
    if (!crest?.enabled || crest.licensed !== true) {
      return {
        ok: false,
        reason: "El escudo no está disponible o no tiene licencia.",
      };
    }
  }
  if (look.kit.sponsorId) {
    const sponsor = catalog.items.find((i) => i.id === look.kit.sponsorId);
    if (!sponsor?.enabled || sponsor.licensed !== true) {
      return {
        ok: false,
        reason: "El sponsor no está disponible o no tiene licencia.",
      };
    }
  }

  return { ok: true, look };
}

/** Merge parcial sobre el default (útil para tests / seeds). */
export function mergeAvatarLook(
  patch: Partial<AvatarLook> & {
    kit?: Partial<AvatarLook["kit"]>;
    hair?: Partial<AvatarLook["hair"]>;
    ball?: Partial<AvatarLook["ball"]>;
    skin?: Partial<AvatarLook["skin"]>;
  },
): AvatarLookValidation {
  const base = cloneDefaultAvatarLook();
  const merged: AvatarLook = {
    ...base,
    ...patch,
    skin: { ...base.skin, ...patch.skin },
    hair: { ...base.hair, ...patch.hair },
    eyes: { ...base.eyes, ...patch.eyes },
    brows: { ...base.brows, ...patch.brows },
    expression: { ...base.expression, ...patch.expression },
    kit: { ...base.kit, ...patch.kit },
    ball: { ...base.ball, ...patch.ball },
    accessories: patch.accessories ?? base.accessories,
  };
  return parseAvatarLook(merged);
}
