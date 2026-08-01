import { normalizeAnswer } from "@/domain/games/normalize";
import { scoreWithTimeBonus } from "@/domain/games/score";

export type FutAnagramaItem = {
  id: string;
  answer: string;
  acceptedAliases: string[];
  hint?: string;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicFutAnagrama = {
  id: string;
  scrambled: string;
  hint?: string;
  letterCount: number;
};

/** Mezcla determinista de letras (Fisher–Yates con seed). */
export function scrambleLetters(word: string, seed: string): string {
  const chars = [...word.replace(/\s+/g, "").toUpperCase()];
  if (chars.length < 2) return chars.join(" ");
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = (h >>> 0) % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  // Si quedó igual, rotar una posición para que siempre se vea distinto.
  if (chars.join("") === word.replace(/\s+/g, "").toUpperCase()) {
    chars.push(chars.shift()!);
  }
  return chars.join(" ");
}

export function toPublicFutAnagrama(
  item: FutAnagramaItem,
  seed: string,
): PublicFutAnagrama {
  return {
    id: item.id,
    scrambled: scrambleLetters(item.answer, `${seed}:${item.id}`),
    letterCount: item.answer.replace(/\s+/g, "").length,
    ...(item.hint ? { hint: item.hint } : {}),
  };
}

export function isFutAnagramaCorrect(
  item: FutAnagramaItem,
  answerRaw: string,
): boolean {
  const answer = normalizeAnswer(answerRaw);
  const accepted = [item.answer, ...item.acceptedAliases].map(normalizeAnswer);
  return accepted.includes(answer);
}

export function scoreFutAnagramaAnswers(
  items: FutAnagramaItem[],
  answers: Array<{ itemId: string; answerText: string }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (q && isFutAnagramaCorrect(q, a.answerText)) correct++;
  }
  return scoreWithTimeBonus(correct, items.length, durationMs, targetDurationSec);
}
