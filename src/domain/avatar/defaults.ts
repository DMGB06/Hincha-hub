import type { AvatarLook } from "./types";

/** Look por defecto — IDs deben existir en items.json cuando AV1 llene el catálogo. */
export const DEFAULT_AVATAR_LOOK: AvatarLook = {
  schema: 1,
  pose: "front_idle_ball_side",
  skin: { tone: "#FB9D86" },
  hair: { id: "hair_01", color: "#996555" },
  eyes: { id: "eye_01" },
  brows: { id: "brow_01" },
  expression: { id: "mouth_smile" },
  kit: {
    jerseyId: "jersey_tee",
    shortsId: "shorts_classic",
    socksId: "socks_long",
    shoesId: "shoe_01",
    primary: "#1AA5C7",
    secondary: "#FFFFFF",
    trim: "#3AB7D3",
    number: null,
    crestId: null,
    sponsorId: null,
  },
  ball: {
    id: "ball_classic",
    // Paneles azul marino + claros del arte Recraft (Hincha.svg)
    primary: "#2F3252",
    secondary: "#FEFEFE",
  },
  accessories: [],
};

export function cloneDefaultAvatarLook(): AvatarLook {
  return structuredClone(DEFAULT_AVATAR_LOOK);
}
