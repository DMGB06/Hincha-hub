import { scoreWithTimeBonus } from "@/domain/games/score";

export type DobleCondicionItem = {
  id: string;
  conditionA: string;
  conditionB: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explain?: string;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicDobleCondicion = {
  id: string;
  conditionA: string;
  conditionB: string;
  choices: string[];
};

export function toPublicDobleCondicion(
  item: DobleCondicionItem,
): PublicDobleCondicion {
  return {
    id: item.id,
    conditionA: item.conditionA,
    conditionB: item.conditionB,
    choices: [...item.choices],
  };
}

export function scoreDobleCondicionAnswers(
  items: DobleCondicionItem[],
  answers: Array<{ itemId: string; choiceIndex: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (q && a.choiceIndex === q.correctIndex) correct++;
  }
  return scoreWithTimeBonus(correct, items.length, durationMs, targetDurationSec);
}
