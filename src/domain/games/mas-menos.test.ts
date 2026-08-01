import { describe, expect, it } from "vitest";
import {
  masMenosPoints,
  scoreMasMenosAnswers,
  toPublicMasMenos,
  type MasMenosItem,
} from "@/domain/games/mas-menos";

const item: MasMenosItem = {
  id: "mm1",
  prompt: "¿Cuántos goles?",
  value: 15,
  min: 5,
  max: 25,
  unit: "goles",
};

describe("mas-menos", () => {
  it("oculta el valor real", () => {
    const pub = toPublicMasMenos(item);
    expect(pub).toEqual({
      id: "mm1",
      prompt: "¿Cuántos goles?",
      min: 5,
      max: 25,
      unit: "goles",
    });
    expect(pub).not.toHaveProperty("value");
  });

  it("exacto da 100, lejos da 0", () => {
    expect(masMenosPoints(item, 15)).toBe(100);
    expect(masMenosPoints(item, 5)).toBe(0);
    expect(masMenosPoints(item, 14)).toBeGreaterThan(70);
  });

  it("score suma puntos por cercanía", () => {
    const result = scoreMasMenosAnswers(
      [item],
      [{ itemId: "mm1", value: 15 }],
      0,
      45,
    );
    expect(result.correct).toBe(1);
    expect(result.score).toBe(150);
  });

  it("valor fuera de rango se recorta al rango", () => {
    expect(masMenosPoints(item, 999)).toBe(masMenosPoints(item, 25));
  });
});
