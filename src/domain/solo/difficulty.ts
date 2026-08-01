import { seededShuffle } from "@/domain/games/shuffle";

export const DIFFICULTIES = ["facil", "medio", "dificil"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  facil: "Fácil",
  medio: "Medio",
  dificil: "Difícil",
};

/** Multiplicador de score en modo práctica según dificultad elegida. */
export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  facil: 1,
  medio: 1.25,
  dificil: 1.5,
};

export function parseDifficulty(value: unknown): Difficulty | null {
  return (DIFFICULTIES as readonly unknown[]).includes(value)
    ? (value as Difficulty)
    : null;
}

export function applyDifficultyMultiplier(
  score: number,
  difficulty: Difficulty,
): number {
  return Math.round(score * DIFFICULTY_MULTIPLIER[difficulty]);
}

/**
 * Composición del daily con curva ascendente: ~40% fácil, ~20% difícil,
 * el resto medio, en orden fácil → medio → difícil. Sesiones muy cortas
 * (1-2 ítems) quedan todas en medio.
 */
export function dailyDifficultyPlan(count: number): Difficulty[] {
  if (count <= 0) return [];
  if (count <= 2) return Array.from({ length: count }, () => "medio");
  const facil = Math.round(count * 0.4);
  const dificil = Math.max(1, Math.round(count * 0.2));
  const medio = Math.max(0, count - facil - dificil);
  return [
    ...Array.from({ length: facil }, (): Difficulty => "facil"),
    ...Array.from({ length: medio }, (): Difficulty => "medio"),
    ...Array.from({ length: dificil }, (): Difficulty => "dificil"),
  ];
}

/** Orden de bandas donde buscar cuando la pedida no tiene contenido. */
const BAND_FALLBACK: Record<Difficulty, Difficulty[]> = {
  facil: ["facil", "medio", "dificil"],
  medio: ["medio", "facil", "dificil"],
  dificil: ["dificil", "medio", "facil"],
};

/**
 * Elige ítems del pool siguiendo un plan de dificultades (determinista por
 * seed, sin repetidos). Si una banda se queda sin contenido cae a la vecina,
 * así una sesión nunca se corta por falta de ítems etiquetados.
 */
export function pickByDifficulty<
  T extends { id: string; difficulty?: Difficulty },
>(pool: T[], seed: string, plan: Difficulty[]): T[] {
  const bands: Record<Difficulty, T[]> = { facil: [], medio: [], dificil: [] };
  for (const item of pool) {
    bands[item.difficulty ?? "medio"].push(item);
  }
  for (const d of DIFFICULTIES) {
    bands[d] = seededShuffle(bands[d], `${seed}:${d}`);
  }
  const out: T[] = [];
  for (const want of plan) {
    for (const band of BAND_FALLBACK[want]) {
      const next = bands[band].shift();
      if (next) {
        out.push(next);
        break;
      }
    }
  }
  return out;
}
