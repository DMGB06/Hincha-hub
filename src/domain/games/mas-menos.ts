import { scoreWithTimeBonus } from "@/domain/games/score";

export type MasMenosItem = {
  id: string;
  prompt: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicMasMenos = {
  id: string;
  prompt: string;
  min: number;
  max: number;
  unit?: string;
};

export function toPublicMasMenos(item: MasMenosItem): PublicMasMenos {
  return {
    id: item.id,
    prompt: item.prompt,
    min: item.min,
    max: item.max,
    ...(item.unit ? { unit: item.unit } : {}),
  };
}

/** Puntos por cercanía: exacto = 100, cae linealmente hasta 0 a un cuarto del rango. */
export function masMenosPoints(item: MasMenosItem, value: number): number {
  const clamped = Math.min(Math.max(value, item.min), item.max);
  const span = Math.max(item.max - item.min, 1);
  const dist = Math.abs(clamped - item.value);
  return Math.round(100 * Math.max(0, 1 - dist / (span * 0.25)));
}

export function scoreMasMenosAnswers(
  items: MasMenosItem[],
  answers: Array<{ itemId: string; value: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let points = 0;
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (!q || !Number.isFinite(a.value)) continue;
    points += masMenosPoints(q, a.value);
    const span = Math.max(q.max - q.min, 1);
    // "Acierto" = quedar a 5% del rango o menos (incluye el exacto).
    if (Math.abs(a.value - q.value) <= span * 0.05) correct++;
  }
  const total = items.length;
  const withBonus = scoreWithTimeBonus(
    correct,
    total,
    durationMs,
    targetDurationSec,
  );
  return { score: points + (withBonus.score - correct * 100), correct, total };
}
