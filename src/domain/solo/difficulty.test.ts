import { describe, expect, it } from "vitest";
import {
  applyDifficultyMultiplier,
  dailyDifficultyPlan,
  parseDifficulty,
  pickByDifficulty,
  type Difficulty,
} from "@/domain/solo/difficulty";

type Item = { id: string; difficulty?: Difficulty };

function makePool(counts: { facil: number; medio: number; dificil: number }): Item[] {
  const pool: Item[] = [];
  for (const d of ["facil", "medio", "dificil"] as const) {
    for (let i = 0; i < counts[d]; i++) {
      pool.push({ id: `${d}-${i}`, difficulty: d });
    }
  }
  return pool;
}

describe("parseDifficulty", () => {
  it("acepta las tres bandas", () => {
    expect(parseDifficulty("facil")).toBe("facil");
    expect(parseDifficulty("medio")).toBe("medio");
    expect(parseDifficulty("dificil")).toBe("dificil");
  });

  it("rechaza valores inválidos", () => {
    expect(parseDifficulty("hard")).toBeNull();
    expect(parseDifficulty("")).toBeNull();
    expect(parseDifficulty(1)).toBeNull();
    expect(parseDifficulty(undefined)).toBeNull();
    expect(parseDifficulty(null)).toBeNull();
  });
});

describe("applyDifficultyMultiplier", () => {
  it("aplica ×1 / ×1.25 / ×1.5", () => {
    expect(applyDifficultyMultiplier(800, "facil")).toBe(800);
    expect(applyDifficultyMultiplier(800, "medio")).toBe(1000);
    expect(applyDifficultyMultiplier(800, "dificil")).toBe(1200);
  });

  it("redondea al entero más cercano", () => {
    expect(applyDifficultyMultiplier(333, "medio")).toBe(416); // 416.25
    expect(applyDifficultyMultiplier(333, "dificil")).toBe(500); // 499.5
  });
});

describe("dailyDifficultyPlan", () => {
  it("sesiones de 1-2 ítems quedan en medio", () => {
    expect(dailyDifficultyPlan(0)).toEqual([]);
    expect(dailyDifficultyPlan(1)).toEqual(["medio"]);
    expect(dailyDifficultyPlan(2)).toEqual(["medio", "medio"]);
  });

  it("reparte ~40% fácil / ~20% difícil con curva ascendente", () => {
    expect(dailyDifficultyPlan(3)).toEqual(["facil", "medio", "dificil"]);
    expect(dailyDifficultyPlan(5)).toEqual([
      "facil",
      "facil",
      "medio",
      "medio",
      "dificil",
    ]);
    expect(dailyDifficultyPlan(8)).toEqual([
      "facil",
      "facil",
      "facil",
      "medio",
      "medio",
      "medio",
      "dificil",
      "dificil",
    ]);
  });

  it("siempre devuelve exactamente count entradas", () => {
    for (let count = 1; count <= 12; count++) {
      expect(dailyDifficultyPlan(count)).toHaveLength(count);
    }
  });
});

describe("pickByDifficulty", () => {
  it("respeta la banda pedida cuando hay contenido suficiente", () => {
    const pool = makePool({ facil: 5, medio: 5, dificil: 5 });
    const plan: Difficulty[] = ["dificil", "dificil", "dificil"];
    const picked = pickByDifficulty(pool, "seed-1", plan);
    expect(picked).toHaveLength(3);
    expect(picked.every((i) => i.difficulty === "dificil")).toBe(true);
  });

  it("es determinista por seed y sin repetidos", () => {
    const pool = makePool({ facil: 4, medio: 4, dificil: 4 });
    const plan = dailyDifficultyPlan(8);
    const a = pickByDifficulty(pool, "seed-x", plan);
    const b = pickByDifficulty(pool, "seed-x", plan);
    expect(a.map((i) => i.id)).toEqual(b.map((i) => i.id));
    expect(new Set(a.map((i) => i.id)).size).toBe(a.length);
  });

  it("cae a bandas vecinas cuando la pedida se agota", () => {
    const pool = makePool({ facil: 3, medio: 3, dificil: 1 });
    const plan: Difficulty[] = ["dificil", "dificil", "dificil", "dificil"];
    const picked = pickByDifficulty(pool, "seed-2", plan);
    expect(picked).toHaveLength(4);
    expect(picked.filter((i) => i.difficulty === "dificil")).toHaveLength(1);
    // el resto se llena con medio antes que con fácil
    expect(picked.filter((i) => i.difficulty === "medio")).toHaveLength(3);
  });

  it("ítems sin etiqueta cuentan como medio", () => {
    const pool: Item[] = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const picked = pickByDifficulty(pool, "seed-3", ["medio", "medio"]);
    expect(picked).toHaveLength(2);
  });

  it("no se corta aunque el pool sea más chico que el plan", () => {
    const pool = makePool({ facil: 1, medio: 1, dificil: 0 });
    const picked = pickByDifficulty(pool, "seed-4", dailyDifficultyPlan(5));
    expect(picked).toHaveLength(2);
  });
});
