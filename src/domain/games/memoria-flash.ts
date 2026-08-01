import { scoreWithTimeBonus } from "@/domain/games/score";
import { seededShuffle } from "@/domain/games/shuffle";

/** Fila del banco de contenido. */
export type MemoriaFlashItem = {
  id: string;
  theme: string;
  shown: string[];
  intruder: string;
  difficulty?: "facil" | "medio" | "dificil";
};

/** Ítem jugable guardado en el snapshot de la sesión (server-only). */
export type MemoriaFlashPlayable = {
  id: string;
  theme: string;
  shown: string[];
  grid: string[];
  intruderIndex: number;
};

export type PublicMemoriaFlash = {
  id: string;
  theme: string;
  shown: string[];
  grid: string[];
};

/** Arma la grilla mezclada (mostrados + intruso) de forma determinista por seed. */
export function buildMemoriaPlayable(
  item: MemoriaFlashItem,
  seed: string,
): MemoriaFlashPlayable {
  const grid = seededShuffle([...item.shown, item.intruder], seed);
  return {
    id: item.id,
    theme: item.theme,
    shown: [...item.shown],
    grid,
    intruderIndex: grid.indexOf(item.intruder),
  };
}

export function toPublicMemoriaFlash(
  item: MemoriaFlashPlayable,
): PublicMemoriaFlash {
  return {
    id: item.id,
    theme: item.theme,
    shown: [...item.shown],
    grid: [...item.grid],
  };
}

export function scoreMemoriaFlashAnswers(
  items: MemoriaFlashPlayable[],
  answers: Array<{ itemId: string; choiceIndex: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (q && a.choiceIndex === q.intruderIndex) correct++;
  }
  return scoreWithTimeBonus(correct, items.length, durationMs, targetDurationSec);
}
