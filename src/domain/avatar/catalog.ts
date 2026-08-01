import type {
  AvatarCatalog,
  AvatarCatalogItem,
  AvatarLayerId,
  AvatarSlotsCatalog,
} from "./types";

export const AVATAR_VIEW_BOX = "0 0 1024 1024";

/** Capas core AV0–AV2 (sin accesorios AV3+). */
export const CORE_AVATAR_LAYER_IDS: readonly AvatarLayerId[] = [
  "shadow_ground",
  "hair_back",
  "body_skin",
  "socks",
  "shoes",
  "shorts",
  "jersey",
  "face_base",
  "eyes",
  "brows",
  "mouth",
  "hair_front",
  "ball",
] as const;

export function sortLayersByZ(
  layers: AvatarSlotsCatalog["layers"],
): AvatarSlotsCatalog["layers"] {
  return [...layers].sort((a, b) => a.z - b.z);
}

export function getItemById(
  catalog: AvatarCatalog,
  id: string,
): AvatarCatalogItem | undefined {
  return catalog.items.find((item) => item.id === id && item.enabled);
}

export function listItemsForSlot(
  catalog: AvatarCatalog,
  slot: AvatarCatalogItem["slot"],
): AvatarCatalogItem[] {
  return catalog.items.filter((item) => item.slot === slot && item.enabled);
}

export function assertSlotsCatalogValid(
  slots: AvatarSlotsCatalog,
): string | null {
  if (slots.viewBox !== AVATAR_VIEW_BOX) {
    return `viewBox debe ser "${AVATAR_VIEW_BOX}".`;
  }
  if (slots.poseDefault !== "front_idle_ball_side") {
    return "poseDefault inválida.";
  }
  const seen = new Set<string>();
  const zs = new Set<number>();
  for (const layer of slots.layers) {
    if (seen.has(layer.id)) {
      return `Capa duplicada: ${layer.id}`;
    }
    seen.add(layer.id);
    if (zs.has(layer.z)) {
      return `z duplicado: ${layer.z}`;
    }
    zs.add(layer.z);
  }
  for (const id of CORE_AVATAR_LAYER_IDS) {
    if (!seen.has(id)) {
      return `Falta capa core: ${id}`;
    }
  }
  return null;
}

/** Arma un catálogo mínimo (AV0) a partir de JSON parseados. */
export function buildAvatarCatalog(input: {
  slots: AvatarSlotsCatalog;
  items?: AvatarCatalogItem[];
  kits?: AvatarCatalog["kits"];
  poses?: AvatarCatalog["poses"];
}): { ok: true; catalog: AvatarCatalog } | { ok: false; reason: string } {
  const slotsErr = assertSlotsCatalogValid(input.slots);
  if (slotsErr) return { ok: false, reason: slotsErr };

  return {
    ok: true,
    catalog: {
      slots: {
        ...input.slots,
        layers: sortLayersByZ(input.slots.layers),
      },
      items: input.items ?? [],
      kits: input.kits ?? [],
      poses: input.poses ?? [
        {
          id: "front_idle_ball_side",
          label: "Frente con balón",
          sockets: {
            hand_r: { x: 620, y: 640, rot: 0 },
            head: { x: 512, y: 280 },
            neck: { x: 512, y: 360 },
          },
        },
      ],
    },
  };
}
