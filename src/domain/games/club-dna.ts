export type ClubDnaPuzzle = {
  id: string;
  names: [string, string, string, string];
  puzzleType: "who_out" | "what_links";
  answer: string;
  acceptedAliases: string[];
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicClubDna = {
  id: string;
  names: [string, string, string, string];
  puzzleType: "who_out" | "what_links";
};

export function normalizeClubDnaAnswer(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export function toPublicClubDna(puzzle: ClubDnaPuzzle): PublicClubDna {
  return {
    id: puzzle.id,
    names: puzzle.names,
    puzzleType: puzzle.puzzleType,
  };
}

export function isClubDnaCorrect(
  puzzle: ClubDnaPuzzle,
  answerRaw: string,
): boolean {
  const answer = normalizeClubDnaAnswer(answerRaw);
  const accepted = [
    puzzle.answer,
    ...puzzle.acceptedAliases,
  ].map(normalizeClubDnaAnswer);
  return accepted.includes(answer);
}

export function scoreClubDnaAnswer(
  puzzle: ClubDnaPuzzle,
  answerRaw: string,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const correct = isClubDnaCorrect(puzzle, answerRaw) ? 1 : 0;
  const total = 1;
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
