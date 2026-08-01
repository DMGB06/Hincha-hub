import { scoreWithTimeBonus } from "@/domain/games/score";

export type VarMentalVerdict = "valido" | "anulado";

export type VarMentalItem = {
  id: string;
  /** Descripción de la jugada. */
  prompt: string;
  correct: VarMentalVerdict;
  /** Nota breve que justifica el fallo (solo servidor / post-partida). */
  factNote?: string;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicVarMentalItem = {
  id: string;
  prompt: string;
};

export function toPublicVarMental(item: VarMentalItem): PublicVarMentalItem {
  return { id: item.id, prompt: item.prompt };
}

export function scoreVarMentalAnswers(
  items: VarMentalItem[],
  answers: Array<{ itemId: string; choice: VarMentalVerdict }>,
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
