import { scoreWithTimeBonus } from "@/domain/games/score";

/** 6 zonas del arco: fila superior (0-2) e inferior (3-5), izq → der. */
export const PENAL_ZONES = 6;
export const MIN_REACTION_MS = 250;
export const MAX_REACTION_MS = 4000;

export type AtajaPenalItem = {
  id: string;
  correctZone: number;
  /** Ventana de reacción que ve el cliente (ms). */
  windowMs: number;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicAtajaPenalItem = {
  id: string;
  windowMs: number;
  /**
   * Zona del tiro: va al cliente para animar la pelota y el feedback
   * atajada/gol en el momento (arcade, sin round-trip por ítem). El score
   * real se recalcula en el servidor con el pool privado, pero un cliente
   * scripteado puede leer esta zona para TODOS los ítems de la sesión de
   * una (se manda entera al armar la sesión) y garantizarse puntaje
   * perfecto sin jugar. Aceptable en Practice (puntaje personal, nadie
   * más lo ve); por eso este juego está excluido del Daily
   * (src/domain/solo/daily.ts), que sí alimenta un leaderboard compartido.
   */
  correctZone: number;
};

export function toPublicAtajaPenal(item: AtajaPenalItem): PublicAtajaPenalItem {
  return {
    id: item.id,
    windowMs: item.windowMs,
    correctZone: item.correctZone,
  };
}

/** ¿La reacción es plausible? Muy rápida = trampa; demasiado lenta = ya pasó. */
export function isPlausibleReaction(
  reactionMs: unknown,
  windowMs: number,
): reactionMs is number {
  return (
    typeof reactionMs === "number" &&
    Number.isFinite(reactionMs) &&
    reactionMs >= MIN_REACTION_MS &&
    reactionMs <= Math.min(MAX_REACTION_MS, windowMs + 500)
  );
}

export function scoreAtajaPenalAnswers(
  items: AtajaPenalItem[],
  answers: Array<{ itemId: string; zone?: number; reactionMs?: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (!q) continue;
    if (
      a.zone === q.correctZone &&
      isPlausibleReaction(a.reactionMs, q.windowMs)
    ) {
      correct++;
    }
  }
  return scoreWithTimeBonus(correct, items.length, durationMs, targetDurationSec);
}
