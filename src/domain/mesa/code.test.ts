import { describe, expect, it } from "vitest";
import {
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from "@/domain/mesa/code";

describe("room code", () => {
  it("normaliza y valida GOL-XXXX", () => {
    expect(normalizeRoomCode(" gol-ab12 ")).toBe("GOL-AB12");
    expect(isValidRoomCode("GOL-AB12")).toBe(true);
    expect(isValidRoomCode("GOL-ab12")).toBe(false);
    expect(isValidRoomCode("ABC-1234")).toBe(false);
  });

  it("genera códigos válidos", () => {
    let i = 0;
    const code = generateRoomCode(() => (i++ % 10) / 10);
    expect(isValidRoomCode(code)).toBe(true);
  });
});
