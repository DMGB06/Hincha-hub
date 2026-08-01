import { scoreWithTimeBonus } from "@/domain/games/score";
import { isPlausibleReaction, MIN_REACTION_MS } from "@/domain/games/ataja-penal";

export { MIN_REACTION_MS };

export type GolazoExactoItem = {
  id: string;
  /** Punto dulce en la barra 0–100. */
  target: number;
  /** Ancho total de la zona verde centrada en target (0–100). */
  sweetWidth: number;
  /** Duración de un ciclo de ida y vuelta de la barra (ms). */
  cycleMs: number;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicGolazoExactoItem = {
  id: string;
  /** El punto dulce es visible: la habilidad es frenar a tiempo, no adivinar. */
  target: number;
  sweetWidth: number;
  cycleMs: number;
};

export function toPublicGolazoExacto(
  item: GolazoExactoItem,
): PublicGolazoExactoItem {
  return {
    id: item.id,
    target: item.target,
    sweetWidth: item.sweetWidth,
    cycleMs: item.cycleMs,
  };
}

/** Puntos por cercanía: 100 dentro del sweet spot, cae a 0 a ±25 de distancia. */
export function golazoPoints(item: GolazoExactoItem, value: number): number {
  const clamped = Math.min(Math.max(value, 0), 100);
  const half = item.sweetWidth / 2;
  const dist = Math.abs(clamped - item.target);
  if (dist <= half) return 100;
  const fade = 25;
  return Math.round(100 * Math.max(0, 1 - (dist - half) / fade));
}

export function scoreGolazoExactoAnswers(
  items: GolazoExactoItem[],
  answers: Array<{ itemId: string; value?: number; reactionMs?: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let points = 0;
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (!q || typeof a.value !== "number" || !Number.isFinite(a.value)) continue;
    // Sin reacción plausible no hay puntos (anti-trampa).
    if (!isPlausibleReaction(a.reactionMs, q.cycleMs * 2)) continue;
    const p = golazoPoints(q, a.value);
    points += p;
    if (p >= 80) correct++;
  }
  const total = items.length;
  // Cap: máximo 100 por ítem + el mismo bonus de tiempo de los juegos MCQ.
  const cappedPoints = Math.min(points, total * 100);
  const withBonus = scoreWithTimeBonus(
    correct,
    total,
    durationMs,
    targetDurationSec,
  );
  return {
    score: cappedPoints + (withBonus.score - correct * 100),
    correct,
    total,
  };
}
