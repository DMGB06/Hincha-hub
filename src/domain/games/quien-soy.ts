import { scoreWithTimeBonus } from "@/domain/games/score";

export type QuienSoyItem = {
  id: string;
  clues: [string, string, string];
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicQuienSoy = {
  id: string;
  clues: [string, string, string];
  choices: string[];
};

export function toPublicQuienSoy(item: QuienSoyItem): PublicQuienSoy {
  return {
    id: item.id,
    clues: [...item.clues],
    choices: [...item.choices],
  };
}

/** Puntos por acierto según pistas usadas: 1 → 100, 2 → 80, 3 → 60. */
export function quienSoyPoints(cluesUsed: number): number {
  if (cluesUsed <= 1) return 100;
  if (cluesUsed === 2) return 80;
  return 60;
}

export function scoreQuienSoyAnswers(
  items: QuienSoyItem[],
  answers: Array<{ itemId: string; choiceIndex: number; cluesUsed: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let points = 0;
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (!q || a.choiceIndex !== q.correctIndex) continue;
    correct++;
    points += quienSoyPoints(a.cluesUsed);
  }
  const total = items.length;
  const withBonus = scoreWithTimeBonus(
    correct,
    total,
    durationMs,
    targetDurationSec,
  );
  return { score: points + (withBonus.score - correct * 100), correct, total };
}
