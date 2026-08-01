export type TriviaQuestion = {
  id: string;
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicTriviaItem = {
  id: string;
  prompt: string;
  choices: string[];
};

export function toPublicTrivia(q: TriviaQuestion): PublicTriviaItem {
  return { id: q.id, prompt: q.prompt, choices: [...q.choices] };
}

export function scoreTriviaAnswers(
  questions: TriviaQuestion[],
  answers: Array<{ itemId: string; choiceIndex: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(questions.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (!q) continue;
    if (a.choiceIndex === q.correctIndex) correct++;
  }
  const total = questions.length;
  const base = correct * 100;
  const capped = Math.min(Math.max(durationMs, 0), targetDurationSec * 1000);
  const timeBonus = Math.max(0, Math.round((1 - capped / (targetDurationSec * 1000)) * 50 * (correct / Math.max(total, 1))));
  return { score: base + timeBonus, correct, total };
}
