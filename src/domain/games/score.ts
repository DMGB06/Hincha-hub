/** Puntaje compartido: 100 por acierto + bonus de velocidad proporcional. */
export function scoreWithTimeBonus(
  correct: number,
  total: number,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const base = correct * 100;
  const capped = Math.min(Math.max(durationMs, 0), targetDurationSec * 1000);
  const timeBonus = Math.max(
    0,
    Math.round(
      (1 - capped / (targetDurationSec * 1000)) *
        50 *
        (correct / Math.max(total, 1)),
    ),
  );
  return { score: base + timeBonus, correct, total };
}
