export type EitherOrItem = {
  id: string;
  prompt: string;
  optionA: string;
  optionB: string;
  correct: "A" | "B";
  factNote?: string;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicEitherOrItem = {
  id: string;
  prompt: string;
  optionA: string;
  optionB: string;
};

export function toPublicEitherOr(item: EitherOrItem): PublicEitherOrItem {
  return {
    id: item.id,
    prompt: item.prompt,
    optionA: item.optionA,
    optionB: item.optionB,
  };
}

export function scoreEitherOrAnswers(
  items: EitherOrItem[],
  answers: Array<{ itemId: string; choice: "A" | "B" }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (!q) continue;
    if (a.choice === q.correct) correct++;
  }
  const total = items.length;
  const base = correct * 100;
  const capped = Math.min(Math.max(durationMs, 0), targetDurationSec * 1000);
  const timeBonus = Math.max(
    0,
    Math.round((1 - capped / (targetDurationSec * 1000)) * 50 * (correct / Math.max(total, 1))),
  );
  return { score: base + timeBonus, correct, total };
}
