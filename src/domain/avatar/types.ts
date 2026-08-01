/** Capas de dibujo del avatar (z-order fijo en slots.json). */
export type AvatarLayerId =
  | "shadow_ground"
  | "hair_back"
  | "body_skin"
  | "socks"
  | "shoes"
  | "shorts"
  | "jersey"
  | "jersey_number"
  | "face_base"
  | "eyes"
  | "brows"
  | "mouth"
  | "hair_front"
  | "ball"
  | "glasses"
  | "earrings"
  | "wrists"
  | "gloves"
  | "headband"
  | "hat";

/** Slots de catálogo (ítems equipables). */
export type AvatarSlotId =
  | "hair"
  | "eyes"
  | "brows"
  | "mouth"
  | "jersey"
  | "shorts"
  | "socks"
  | "shoes"
  | "ball"
  | "glasses"
  | "hat"
  | "headband"
  | "earrings"
  | "wrists"
  | "gloves";

export type AvatarAccessorySlot =
  | "glasses"
  | "hat"
  | "headband"
  | "earrings"
  | "wrists"
  | "gloves";

export type AvatarPoseId = "front_idle_ball_side";

export type AvatarKitColors = {
  primary: string;
  secondary: string;
  trim: string;
};

export type AvatarLookKit = AvatarKitColors & {
  jerseyId: string;
  shortsId: string;
  socksId: string;
  shoesId: string;
  number: number | null;
  crestId: string | null;
  sponsorId: string | null;
};

export type AvatarLookAccessory = {
  slot: AvatarAccessorySlot;
  id: string | null;
  color?: string;
};

/**
 * Recipe persistible del avatar (schema versionado).
 * No es un PNG: el runtime ensambla capas desde el catálogo.
 */
export type AvatarLook = {
  schema: 1;
  pose: AvatarPoseId;
  skin: { tone: string };
  hair: { id: string; color: string };
  eyes: { id: string };
  brows: { id: string };
  expression: { id: string };
  kit: AvatarLookKit;
  ball: { id: string; primary: string; secondary: string };
  accessories: AvatarLookAccessory[];
};

export type AvatarLookValidation =
  | { ok: true; look: AvatarLook }
  | { ok: false; reason: string };

export type AvatarCatalogItem = {
  id: string;
  slot: AvatarSlotId;
  /** Capas que aporta este ítem (ej. hair → hair_back + hair_front). */
  zParts: AvatarLayerId[];
  assets: Record<string, string>;
  tintGroup?: string;
  tags?: string[];
  enabled: boolean;
  minLevel?: number;
  /** Racha daily mínima (días). */
  minDailyStreak?: number;
  medalKey?: string;
  licensed?: boolean;
};

export type AvatarSlotsCatalog = {
  viewBox: string;
  poseDefault: AvatarPoseId;
  layers: Array<{
    id: AvatarLayerId;
    z: number;
    tintGroup?: string;
    tintGroups?: string[];
  }>;
};

export type AvatarCatalog = {
  slots: AvatarSlotsCatalog;
  items: AvatarCatalogItem[];
  kits: Array<{
    id: string;
    label: string;
    primary: string;
    secondary: string;
    trim: string;
  }>;
  poses: Array<{
    id: AvatarPoseId;
    label: string;
    sockets: Record<string, { x: number; y: number; rot?: number }>;
  }>;
};
