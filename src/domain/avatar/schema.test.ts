import { describe, expect, it } from "vitest";
import {
  assertSlotsCatalogValid,
  buildAvatarCatalog,
  cloneDefaultAvatarLook,
  DEFAULT_AVATAR_LOOK,
  parseAvatarLook,
  validateAvatarLookAgainstCatalog,
} from "@/domain/avatar";
import slotsJson from "../../../public/avatars/catalog/slots.json";
import type { AvatarCatalogItem, AvatarSlotsCatalog } from "@/domain/avatar";

const slots = slotsJson as AvatarSlotsCatalog;

const stubItems: AvatarCatalogItem[] = [
  {
    id: "hair_01",
    slot: "hair",
    zParts: ["hair_back", "hair_front"],
    assets: {},
    enabled: true,
  },
  {
    id: "eye_01",
    slot: "eyes",
    zParts: ["eyes"],
    assets: {},
    enabled: true,
  },
  {
    id: "brow_01",
    slot: "brows",
    zParts: ["brows"],
    assets: {},
    enabled: true,
  },
  {
    id: "mouth_smile",
    slot: "mouth",
    zParts: ["mouth"],
    assets: {},
    enabled: true,
  },
  {
    id: "jersey_tee",
    slot: "jersey",
    zParts: ["jersey"],
    assets: {},
    enabled: true,
  },
  {
    id: "shorts_classic",
    slot: "shorts",
    zParts: ["shorts"],
    assets: {},
    enabled: true,
  },
  {
    id: "socks_long",
    slot: "socks",
    zParts: ["socks"],
    assets: {},
    enabled: true,
  },
  {
    id: "shoe_01",
    slot: "shoes",
    zParts: ["shoes"],
    assets: {},
    enabled: true,
  },
  {
    id: "ball_classic",
    slot: "ball",
    zParts: ["ball"],
    assets: {},
    enabled: true,
  },
];

describe("avatar slots catalog (AV0)", () => {
  it("acepta slots.json congelado", () => {
    expect(assertSlotsCatalogValid(slots)).toBeNull();
    const built = buildAvatarCatalog({ slots });
    expect(built.ok).toBe(true);
  });
});

describe("parseAvatarLook", () => {
  it("acepta el look por defecto", () => {
    const result = parseAvatarLook(DEFAULT_AVATAR_LOOK);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.look.schema).toBe(1);
      expect(result.look.skin.tone).toBe("#FB9D86");
    }
  });

  it("rechaza schema desconocido", () => {
    const result = parseAvatarLook({ ...DEFAULT_AVATAR_LOOK, schema: 99 });
    expect(result.ok).toBe(false);
  });

  it("rechaza color inválido", () => {
    const look = cloneDefaultAvatarLook();
    look.hair.color = "black";
    expect(parseAvatarLook(look).ok).toBe(false);
  });

  it("rechaza número de kit fuera de rango", () => {
    const look = cloneDefaultAvatarLook();
    look.kit.number = 100;
    expect(parseAvatarLook(look).ok).toBe(false);
  });
});

describe("validateAvatarLookAgainstCatalog", () => {
  it("acepta default cuando el catálogo stub tiene los ids", () => {
    const built = buildAvatarCatalog({ slots, items: stubItems });
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const result = validateAvatarLookAgainstCatalog(
      DEFAULT_AVATAR_LOOK,
      built.catalog,
    );
    expect(result.ok).toBe(true);
  });

  it("rechaza hair desconocido", () => {
    const built = buildAvatarCatalog({ slots, items: stubItems });
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const look = cloneDefaultAvatarLook();
    look.hair.id = "hair_99";
    const result = validateAvatarLookAgainstCatalog(look, built.catalog);
    expect(result.ok).toBe(false);
  });

  it("rechaza crest sin licensed", () => {
    const built = buildAvatarCatalog({
      slots,
      items: [
        ...stubItems,
        {
          id: "crest_fake",
          slot: "jersey",
          zParts: ["jersey"],
          assets: {},
          enabled: true,
          licensed: false,
        },
      ],
    });
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const look = cloneDefaultAvatarLook();
    look.kit.crestId = "crest_fake";
    const result = validateAvatarLookAgainstCatalog(look, built.catalog);
    expect(result.ok).toBe(false);
  });
});
