export const CAMISETA_PATTERNS = [
  "solid",
  "stripes",
  "hoops",
  "sash",
  "band",
  "halves",
] as const;

export type CamisetaPattern = (typeof CAMISETA_PATTERNS)[number];

export type CamisetaCodigoItem = {
  id: string;
  pattern: CamisetaPattern;
  /** colors[0] = principal, colors[1] = secundario (rayas/banda/mangas). */
  colors: string[];
  /** Pista opcional para desambiguar (liga, país…). */
  hint?: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicCamisetaCodigoItem = {
  id: string;
  pattern: CamisetaPattern;
  colors: string[];
  hint?: string;
  choices: string[];
};

export function toPublicCamisetaCodigo(
  item: CamisetaCodigoItem,
): PublicCamisetaCodigoItem {
  return {
    id: item.id,
    pattern: item.pattern,
    colors: [...item.colors],
    ...(item.hint ? { hint: item.hint } : {}),
    choices: [...item.choices],
  };
}

export function scoreCamisetaCodigoAnswers(
  items: CamisetaCodigoItem[],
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
