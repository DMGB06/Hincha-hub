import {
  DEFAULT_AVATAR_LOOK,
  type AvatarAccessorySlot,
  type AvatarLayerId,
  type AvatarLook,
} from "@/domain/avatar";

export type AssembledLayer = {
  id: AvatarLayerId;
  z: number;
  /** Public URL path, e.g. /avatars/hair/hair_01/front.svg */
  src?: string;
  /** SVG inline (número de camiseta, etc.). */
  inlineSvg?: string;
  tints: Record<string, string>;
};

type LayerSpec = {
  id: AvatarLayerId;
  z: number;
  tintGroup?: string;
  tintGroups?: string[];
};

type CatalogItemLike = {
  id: string;
  slot: string;
  enabled: boolean;
  assets: Record<string, string>;
  zParts?: string[];
};

type CatalogLike = {
  slots: { layers: LayerSpec[] };
  items: CatalogItemLike[];
};

const ACCESSORY_LAYER: Record<AvatarAccessorySlot, AvatarLayerId> = {
  glasses: "glasses",
  hat: "hat",
  headband: "headband",
  earrings: "earrings",
  wrists: "wrists",
  gloves: "gloves",
};

function item(
  catalog: CatalogLike,
  id: string,
): CatalogItemLike | undefined {
  return catalog.items.find((entry) => entry.id === id && entry.enabled);
}

function requireAsset(
  entry: CatalogItemLike | undefined,
  part: string,
  label: string,
): string {
  const src = entry?.assets[part];
  if (!src) {
    throw new Error(`Falta asset "${part}" para ${label}.`);
  }
  return src;
}

function kitTints(look: AvatarLook): Record<string, string> {
  return {
    primary: look.kit.primary,
    secondary: look.kit.secondary,
    trim: look.kit.trim,
  };
}

/** Aclara (amount > 0) u oscurece (amount < 0) un hex hacia blanco/negro. */
function shiftHex(hex: string, amount: number): string {
  const n = hex.replace("#", "");
  if (n.length !== 6) return hex;
  const target = amount >= 0 ? 255 : 0;
  const f = Math.min(1, Math.abs(amount));
  const mix = (c: number) =>
    Math.round(c + (target - c) * f)
      .toString(16)
      .padStart(2, "0");
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return `#${mix(r)}${mix(g)}${mix(b)}`.toUpperCase();
}

const sameColor = (a?: string | null, b?: string | null) =>
  (a ?? "").toUpperCase() === (b ?? "").toUpperCase();

/** Colores de botas por variante (shoe_01 = naranja original Recraft). */
const SHOE_COLORS: Record<string, string> = {
  shoe_02: "#1D3557",
  shoe_03: "#2A9D8F",
};

/**
 * Tintes del personaje Recraft. Solo se envía un tint cuando difiere del
 * default: así el arte original (con sus 3 tonos de pelo, sombras, etc.)
 * queda intacto hasta que el usuario cambia un color.
 */
function characterTints(look: AvatarLook): Record<string, string> {
  const d = DEFAULT_AVATAR_LOOK;
  const t: Record<string, string> = {};
  if (!sameColor(look.skin.tone, d.skin.tone)) {
    t.skin = look.skin.tone;
    // Rubor/rodillas: acento apenas más oscuro que la piel elegida
    t.skinShade = shiftHex(look.skin.tone, -0.15);
  }
  if (!sameColor(look.hair.color, d.hair.color)) {
    t.hairFill = look.hair.color;
    t.hairShade = shiftHex(look.hair.color, -0.35);
    t.hairLight = shiftHex(look.hair.color, 0.2);
  }
  if (!sameColor(look.kit.primary, d.kit.primary)) {
    t.primary = look.kit.primary;
    t.primaryLight = shiftHex(look.kit.primary, 0.22);
  }
  if (!sameColor(look.kit.trim, d.kit.trim)) {
    t.trim = look.kit.trim;
    t.trimLight = shiftHex(look.kit.trim, 0.22);
  }
  const shoe = SHOE_COLORS[look.kit.shoesId];
  if (shoe) t.shoeFill = shoe;
  if (!sameColor(look.ball.primary, d.ball.primary)) {
    t.ballPrimary = look.ball.primary;
  }
  if (!sameColor(look.ball.secondary, d.ball.secondary)) {
    t.ballSecondary = look.ball.secondary;
  }
  return t;
}

/**
 * Resuelve el look + catálogo a capas ordenadas por z (atrás → adelante).
 * Capas base (shadow/body/face) siempre desde /avatars/base/.
 */
export function assembleLayers(
  look: AvatarLook,
  catalog: CatalogLike,
): AssembledLayer[] {
  const zById = new Map(catalog.slots.layers.map((l) => [l.id, l.z]));
  const z = (id: AvatarLayerId) => zById.get(id) ?? 0;

  const hair = item(catalog, look.hair.id);
  const eyes = item(catalog, look.eyes.id);
  const brows = item(catalog, look.brows.id);
  const mouth = item(catalog, look.expression.id);
  const jersey = item(catalog, look.kit.jerseyId);
  const shorts = item(catalog, look.kit.shortsId);
  const socks = item(catalog, look.kit.socksId);
  const shoes = item(catalog, look.kit.shoesId);
  const ball = item(catalog, look.ball.id);

  const skin = { skin: look.skin.tone };
  const hairTint = { hairFill: look.hair.color };
  const kit = kitTints(look);
  const ballTint = {
    ballPrimary: look.ball.primary,
    ballSecondary: look.ball.secondary,
  };

  const layers: AssembledLayer[] = [
    {
      id: "shadow_ground",
      z: z("shadow_ground"),
      src: "/avatars/base/shadow.svg",
      tints: {},
    },
    {
      id: "hair_back",
      z: z("hair_back"),
      src: requireAsset(hair, "hair_back", look.hair.id),
      tints: hairTint,
    },
    {
      id: "body_skin",
      z: z("body_skin"),
      /** Personaje Recraft completo (incluye pelota, orden de dibujo original). */
      src: "/avatars/base/character.svg",
      tints: characterTints(look),
    },
    {
      id: "socks",
      z: z("socks"),
      src: requireAsset(socks, "socks", look.kit.socksId),
      tints: kit,
    },
    {
      id: "shoes",
      z: z("shoes"),
      src: requireAsset(shoes, "shoes", look.kit.shoesId),
      tints: {},
    },
    {
      id: "shorts",
      z: z("shorts"),
      src: requireAsset(shorts, "shorts", look.kit.shortsId),
      tints: kit,
    },
    {
      id: "jersey",
      z: z("jersey"),
      src: requireAsset(jersey, "jersey", look.kit.jerseyId),
      tints: kit,
    },
  ];

  layers.push(
    {
      id: "face_base",
      z: z("face_base"),
      src: "/avatars/base/face_base.svg",
      tints: skin,
    },
    {
      id: "eyes",
      z: z("eyes"),
      src: requireAsset(eyes, "eyes", look.eyes.id),
      tints: {},
    },
    {
      id: "brows",
      z: z("brows"),
      src: requireAsset(brows, "brows", look.brows.id),
      tints: {},
    },
    {
      id: "mouth",
      z: z("mouth"),
      src: requireAsset(mouth, "mouth", look.expression.id),
      tints: {},
    },
    {
      id: "hair_front",
      z: z("hair_front"),
      src: requireAsset(hair, "hair_front", look.hair.id),
      tints: hairTint,
    },
    {
      id: "ball",
      z: z("ball"),
      src: requireAsset(ball, "ball", look.ball.id),
      tints: ballTint,
    },
  );

  for (const accessory of look.accessories) {
    if (!accessory.id) continue;
    const entry = item(catalog, accessory.id);
    if (!entry) {
      throw new Error(`Accesorio no disponible: ${accessory.id}`);
    }
    const layerId = ACCESSORY_LAYER[accessory.slot];
    const src =
      entry.assets[layerId] ??
      entry.assets[accessory.slot] ??
      Object.values(entry.assets)[0];
    if (!src) {
      throw new Error(`Falta asset para accesorio ${accessory.id}`);
    }
    const tints: Record<string, string> = {};
    if (accessory.color) {
      tints.primary = accessory.color;
      tints.accessory = accessory.color;
    }
    layers.push({
      id: layerId,
      z: z(layerId),
      src,
      tints,
    });
  }

  return layers.sort((a, b) => a.z - b.z);
}
