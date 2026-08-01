import { describe, expect, it } from "vitest";
import {
  avatarMotionClass,
  resolveAvatarMotion,
} from "@/components/avatar/motion";

describe("avatar motion (AV5)", () => {
  it("arma clases idle/celebrate", () => {
    expect(avatarMotionClass("none")).toBe("hh-avatar-motion");
    expect(avatarMotionClass("idle")).toContain("hh-avatar-motion--idle");
    expect(avatarMotionClass("celebrate")).toContain(
      "hh-avatar-motion--celebrate",
    );
  });

  it("con reduced-motion apaga idle pero mantiene celebrate (acción explícita)", () => {
    expect(resolveAvatarMotion("idle", true)).toBe("none");
    expect(resolveAvatarMotion("celebrate", true)).toBe("celebrate");
    expect(resolveAvatarMotion("idle", false)).toBe("idle");
    expect(resolveAvatarMotion("celebrate", false)).toBe("celebrate");
  });
});
