import { seededShuffle } from "@/domain/games/shuffle";

export type RankeaEntry = { label: string; value: number };

export type RankeaRachaItem = {
  id: string;
  /** Consigna con la dirección del orden (siempre de menor a mayor). */
  prompt: string;
  entries: RankeaEntry[];
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicRankeaRachaItem = {
  id: string;
  prompt: string;
  /** Solo las etiquetas, en el orden barajado de la sesión. */
  entries: string[];
};

/** Baraja las entradas al armar la sesión para que no lleguen ya ordenadas. */
export function shuffleRankeaItem(
  item: RankeaRachaItem,
  seed: string,
): RankeaRachaItem {
  return {
    ...item,
    entries: seededShuffle(item.entries, `${seed}:${item.id}`),
  };
}

export function toPublicRankeaRacha(
  item: RankeaRachaItem,
): PublicRankeaRachaItem {
  return {
    id: item.id,
    prompt: item.prompt,
    entries: item.entries.map((e) => e.label),
  };
}

/** ¿`order` es una permutación válida de los índices de `size` elementos? */
export function isValidOrder(order: unknown, size: number): order is number[] {
  return (
    Array.isArray(order) &&
    order.length === size &&
    order.every((i) => Number.isInteger(i) && i >= 0 && i < size) &&
    new Set(order).size === size
  );
}

export function scoreRankeaRachaAnswers(
  items: RankeaRachaItem[],
  answers: Array<{ itemId: string; order?: number[] }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const item = byId.get(a.itemId);
    if (!item || !isValidOrder(a.order, item.entries.length)) continue;
    // Correcto si la secuencia propuesta queda con valores no decrecientes
    // (tolera empates de valor, aunque el contenido los evita).
    const values = a.order.map((i) => item.entries[i].value);
    const ascending = values.every((v, k) => k === 0 || v >= values[k - 1]);
    if (ascending) correct++;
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
