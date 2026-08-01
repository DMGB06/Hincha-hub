import { describe, expect, it } from "vitest";
import { assembleLayers } from "@/components/avatar/assembleLayers";
import { applyTints } from "@/components/avatar/applyTints";
import {
  cloneDefaultAvatarLook,
  DEFAULT_AVATAR_LOOK,
  validateAvatarLookAgainstCatalog,
} from "@/domain/avatar";
import { loadAvatarCatalogFromDisk } from "@/lib/avatar/loadCatalogDisk";

describe("assembleLayers (AV3)", () => {
  const catalog = loadAvatarCatalogFromDisk();

  it("arma 13 capas core para el look default", () => {
    const layers = assembleLayers(DEFAULT_AVATAR_LOOK, catalog);
    expect(layers).toHaveLength(13);
    expect(layers[0]?.id).toBe("shadow_ground");
    expect(layers.find((l) => l.id === "body_skin")?.src).toContain(
      "character.svg",
    );
    expect(layers.at(-1)?.id).toBe("ball");
  });

  it("cambia hair al cambiar hair.id", () => {
    const look = cloneDefaultAvatarLook();
    look.hair.id = "hair_10";
    const layers = assembleLayers(look, catalog);
    expect(layers.find((l) => l.id === "hair_back")?.src).toContain(
      "hair_10/back",
    );
  });

  it("ignora kit.number (los números ya no se renderizan)", () => {
    const look = cloneDefaultAvatarLook();
    look.kit.number = 10;
    const layers = assembleLayers(look, catalog);
    expect(layers.find((l) => l.id === "jersey_number")).toBeUndefined();
    expect(layers).toHaveLength(13);
  });

  it("incluye gorra y lentes desde accessories", () => {
    const look = cloneDefaultAvatarLook();
    look.accessories = [
      { slot: "hat", id: "hat_cap" },
      { slot: "glasses", id: "glasses_round" },
    ];
    const layers = assembleLayers(look, catalog);
    expect(layers.find((l) => l.id === "hat")?.src).toContain("hat_cap");
    expect(layers.find((l) => l.id === "glasses")?.src).toContain(
      "glasses_round",
    );
  });

  it("propaga tints de kit", () => {
    const look = cloneDefaultAvatarLook();
    look.kit.primary = "#E63946";
    const jersey = assembleLayers(look, catalog).find((l) => l.id === "jersey");
    expect(jersey?.tints.primary).toBe("#E63946");
  });

  it("el look default valida contra el catálogo", () => {
    expect(
      validateAvatarLookAgainstCatalog(DEFAULT_AVATAR_LOOK, catalog).ok,
    ).toBe(true);
  });
});

describe("applyTints", () => {
  it("reemplaza fill en data-tint", () => {
    const svg =
      '<rect data-tint="skin" x="0" fill="#C68642"/><path data-tint="primary" fill="#00B4D8"/>';
    const out = applyTints(svg, { skin: "#FF00AA", primary: "#112233" });
    expect(out).toContain('fill="#FF00AA"');
    expect(out).toContain('fill="#112233"');
  });
});
