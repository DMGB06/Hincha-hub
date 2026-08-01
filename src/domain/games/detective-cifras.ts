import { scoreWithTimeBonus } from "@/domain/games/score";

export type DetectiveCifrasItem = {
  id: string;
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicDetectiveCifras = {
  id: string;
  prompt: string;
  choices: string[];
};

export function toPublicDetectiveCifras(
  item: DetectiveCifrasItem,
): PublicDetectiveCifras {
  return { id: item.id, prompt: item.prompt, choices: [...item.choices] };
}

export function scoreDetectiveCifrasAnswers(
  items: DetectiveCifrasItem[],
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
