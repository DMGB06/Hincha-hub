import { scoreWithTimeBonus } from "@/domain/games/score";

export type MitoVerdadItem = {
  id: string;
  statement: string;
  correct: "mito" | "verdad";
  factNote?: string;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicMitoVerdad = {
  id: string;
  statement: string;
};

export function toPublicMitoVerdad(item: MitoVerdadItem): PublicMitoVerdad {
  return { id: item.id, statement: item.statement };
}

export function scoreMitoVerdadAnswers(
  items: MitoVerdadItem[],
  answers: Array<{ itemId: string; choice: "mito" | "verdad" }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (q && a.choice === q.correct) correct++;
  }
  return scoreWithTimeBonus(correct, items.length, durationMs, targetDurationSec);
}
