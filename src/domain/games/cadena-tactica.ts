export type CadenaTacticaItem = {
  id: string;
  /** Tema de la cadena, p. ej. "Campeones del Mundial". */
  prompt: string;
  /** Eslabones en orden; el que falta es literalmente "?". */
  links: string[];
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicCadenaTacticaItem = {
  id: string;
  prompt: string;
  links: string[];
  choices: string[];
};

export function toPublicCadenaTactica(
  item: CadenaTacticaItem,
): PublicCadenaTacticaItem {
  return {
    id: item.id,
    prompt: item.prompt,
    links: [...item.links],
    choices: [...item.choices],
  };
}

export function scoreCadenaTacticaAnswers(
  items: CadenaTacticaItem[],
  answers: Array<{ itemId: string; choiceIndex: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (!q) continue;
    if (a.choiceIndex === q.correctIndex) correct++;
  }
  const total = items.length;
  const base = correct * 100;
  const capped = Math.min(Math.max(durationMs, 0), targetDurationSec * 1000);
  const timeBonus = Math.max(
    0,
    Math.round(
      (1 - capped / (targetDurationSec * 1000)) * 50 * (correct / Math.max(total, 1)),
    ),
  );
  return { score: base + timeBonus, correct, total };
}
