import { describe, expect, it } from "vitest";
import {
  itemUnlockStatus,
  validateAvatarLookForPlayer,
} from "@/domain/avatar";
import { cloneDefaultAvatarLook } from "@/domain/avatar";
import { loadAvatarCatalogFromDisk } from "@/lib/avatar/loadCatalogDisk";

describe("avatar unlocks (AV4)", () => {
  const catalog = loadAvatarCatalogFromDisk();

  it("hair_04 requiere nivel 3", () => {
    const item = catalog.items.find((i) => i.id === "hair_04")!;
    expect(
      itemUnlockStatus(item, { level: 1, medalKeys: [], dailyStreak: 0 })
        .unlocked,
    ).toBe(false);
    expect(
      itemUnlockStatus(item, { level: 3, medalKeys: [], dailyStreak: 0 })
        .unlocked,
    ).toBe(true);
  });

  it("ball_star requiere medalla score_1000", () => {
    const item = catalog.items.find((i) => i.id === "ball_star")!;
    expect(
      itemUnlockStatus(item, { level: 99, medalKeys: [], dailyStreak: 0 })
        .unlocked,
    ).toBe(false);
    expect(
      itemUnlockStatus(item, {
        level: 1,
        medalKeys: ["score_1000"],
        dailyStreak: 0,
      }).unlocked,
    ).toBe(true);
  });

  it("validateAvatarLookForPlayer bloquea look con hair locked", () => {
    const look = cloneDefaultAvatarLook();
    look.hair.id = "hair_04";
    const result = validateAvatarLookForPlayer(look, catalog, {
      level: 1,
      medalKeys: [],
      dailyStreak: 0,
    });
    expect(result.ok).toBe(false);
  });

  it("validateAvatarLookForPlayer acepta default a nivel 1", () => {
    const result = validateAvatarLookForPlayer(
      cloneDefaultAvatarLook(),
      catalog,
      { level: 1, medalKeys: [], dailyStreak: 0 },
    );
    expect(result.ok).toBe(true);
  });

  it("validateAvatarLookForPlayer rechaza un ítem válido puesto en el slot equivocado", () => {
    // hair_01 existe, está enabled y desbloqueado a nivel 1 — pero es de
    // slot "hair", no "eyes". Sin el chequeo de slot, esto pasaba la
    // validación y rompía el render del avatar (para el dueño y para
    // cualquiera que lo viera) porque el asset de hair_01 no tiene capa
    // para el slot eyes.
    const look = cloneDefaultAvatarLook();
    look.eyes.id = "hair_01";
    const result = validateAvatarLookForPlayer(look, catalog, {
      level: 1,
      medalKeys: [],
      dailyStreak: 0,
    });
    expect(result.ok).toBe(false);
  });
});
