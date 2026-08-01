import { describe, expect, it } from "vitest";
import {
  guessMatchesWord,
  isImpostorParity,
  normalizeClue,
  pickImpostorMemberId,
  shuffleTurnOrder,
  validateImpostorConfig,
} from "@/domain/mesa/impostor-config";

describe("impostor-config", () => {
  it("valida canal de pistas", () => {
    expect(validateImpostorConfig({ clueChannel: "spoken" }).ok).toBe(true);
    expect(validateImpostorConfig({ clueChannel: "typed" }).ok).toBe(true);
    expect(validateImpostorConfig({ clueChannel: "chat" }).ok).toBe(false);
  });

  it("valida pista del impostor (categoría / sin pista)", () => {
    const def = validateImpostorConfig({ clueChannel: "spoken" });
    expect(def.ok && def.config.hintMode).toBe("categoria");
    const sin = validateImpostorConfig({
      clueChannel: "spoken",
      hintMode: "sin_pista",
    });
    expect(sin.ok && sin.config.hintMode).toBe("sin_pista");
    expect(
      validateImpostorConfig({ clueChannel: "spoken", hintMode: "letra" }).ok,
    ).toBe(false);
  });

  it("normaliza pistas", () => {
    expect(normalizeClue("  gol  olímpico ").ok).toBe(true);
    expect(normalizeClue("").ok).toBe(false);
    expect(normalizeClue("x".repeat(81)).ok).toBe(false);
  });

  it("compara guess sin acentos ni mayúsculas", () => {
    expect(guessMatchesWord("Messí", "messi")).toBe(true);
    expect(guessMatchesWord("ronaldo", "Messi")).toBe(false);
  });

  it("elige impostor y baraja turnos", () => {
    expect(pickImpostorMemberId(["a", "b", "c"], () => 0)).toBe("a");
    expect(shuffleTurnOrder(["a", "b", "c"], () => 0)).toHaveLength(3);
  });

  it("detecta paridad 1v1", () => {
    expect(isImpostorParity(["i", "c"], "i")).toBe(true);
    expect(isImpostorParity(["i", "c", "d"], "i")).toBe(false);
    expect(isImpostorParity(["c", "d"], "i")).toBe(false);
  });
});
