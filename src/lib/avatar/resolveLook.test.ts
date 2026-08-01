import { describe, expect, it } from "vitest";
import { DEFAULT_AVATAR_LOOK } from "@/domain/avatar";
import {
  parseStoredAvatarLook,
  resolveAvatarLook,
} from "@/lib/avatar/resolveLook";

describe("resolveAvatarLook", () => {
  it("usa default si no hay look guardado", () => {
    expect(resolveAvatarLook(null)).toEqual(DEFAULT_AVATAR_LOOK);
  });

  it("devuelve el look guardado", () => {
    const look = { ...DEFAULT_AVATAR_LOOK, hair: { id: "hair_02", color: "#111111" } };
    expect(resolveAvatarLook(look).hair.id).toBe("hair_02");
  });
});

describe("parseStoredAvatarLook", () => {
  it("acepta JSON válido", () => {
    expect(parseStoredAvatarLook(DEFAULT_AVATAR_LOOK)?.schema).toBe(1);
  });

  it("devuelve null si está corrupto", () => {
    expect(parseStoredAvatarLook({ schema: 9 })).toBeNull();
  });
});
