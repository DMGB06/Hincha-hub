import { scoreWithTimeBonus } from "@/domain/games/score";

export type CambioDtItem = {
  id: string;
  /** Situación de partido (minuto, marcador, necesidad). */
  situation: string;
  /** Esquema actual, p. ej. "4-4-2". */
  formation: string;
  /** Líneas para dibujar la pizarra actual (sin arquero). */
  lines: number[];
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explainNote?: string;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicCambioDtItem = {
  id: string;
  situation: string;
  formation: string;
  lines: number[];
  choices: string[];
};

export function toPublicCambioDt(item: CambioDtItem): PublicCambioDtItem {
  return {
    id: item.id,
    situation: item.situation,
    formation: item.formation,
    lines: [...item.lines],
    choices: [...item.choices],
  };
}

export function scoreCambioDtAnswers(
  items: CambioDtItem[],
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
