export const DISCUSSION_MS = 40_000;
export const VOTING_MS = 15_000;
export const VOTE_RESULTS_MS = 5_000;
export const ROLE_REVEAL_MS = 2_500;
export const CLUE_TURN_MS = 30_000;
export const FINAL_GUESS_MS = 20_000;
export const CLUE_MAX = 80;
export const MIN_PLAYERS_IMPOSTOR = 3;

export const CLUE_CHANNELS = ["spoken", "typed"] as const;
export type ClueChannel = (typeof CLUE_CHANNELS)[number];

/** Qué ve el Impostor al arrancar: la categoría de la palabra o nada. */
export const HINT_MODES = ["categoria", "sin_pista"] as const;
export type HintMode = (typeof HINT_MODES)[number];

export type ImpostorConfig = {
  clueChannel: ClueChannel;
  hintMode: HintMode;
  discussionMs: number;
  votingMs: number;
  clueTurnMs: number;
  roleRevealMs: number;
  finalGuessMs: number;
};

export type RoomMode = "classic" | "impostor";
export type ImpostorRole = "impostor" | "crew";
export type FactionWinner = "crew" | "impostor";

export type ImpostorClue = {
  memberId: string;
  text: string | null;
  spoken: boolean;
  at: number;
  round: number;
};

export type SecretWord = {
  id: string;
  word: string;
  category: string | null;
};

export function defaultImpostorConfig(
  clueChannel: ClueChannel = "spoken",
  hintMode: HintMode = "categoria",
): ImpostorConfig {
  return {
    clueChannel,
    hintMode,
    discussionMs: DISCUSSION_MS,
    votingMs: VOTING_MS,
    clueTurnMs: CLUE_TURN_MS,
    roleRevealMs: ROLE_REVEAL_MS,
    finalGuessMs: FINAL_GUESS_MS,
  };
}

export function validateImpostorConfig(raw: {
  clueChannel?: unknown;
  hintMode?: unknown;
}): { ok: true; config: ImpostorConfig } | { ok: false; reason: string } {
  const channel = String(raw.clueChannel ?? "spoken");
  if (!(CLUE_CHANNELS as readonly string[]).includes(channel)) {
    return { ok: false, reason: "El canal de pistas debe ser hablado o escrito." };
  }
  const hint = String(raw.hintMode ?? "categoria");
  if (!(HINT_MODES as readonly string[]).includes(hint)) {
    return { ok: false, reason: "La pista del Impostor debe ser categoría o sin pista." };
  }
  return {
    ok: true,
    config: defaultImpostorConfig(channel as ClueChannel, hint as HintMode),
  };
}

export function normalizeClue(
  raw: string,
): { ok: true; text: string } | { ok: false; reason: string } {
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return { ok: false, reason: "La pista no puede estar vacía." };
  if (text.length > CLUE_MAX) {
    return {
      ok: false,
      reason: `La pista no puede superar ${CLUE_MAX} caracteres.`,
    };
  }
  return { ok: true, text };
}

export function normalizeGuess(
  raw: string,
): { ok: true; text: string } | { ok: false; reason: string } {
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return { ok: false, reason: "La palabra no puede estar vacía." };
  if (text.length > 40) {
    return { ok: false, reason: "La palabra es demasiado larga." };
  }
  return { ok: true, text };
}

export function guessMatchesWord(guess: string, secretWord: string): boolean {
  const normalize = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "");
  return normalize(guess) === normalize(secretWord);
}

export function pickImpostorMemberId(
  memberIds: string[],
  random = Math.random,
): string {
  if (!memberIds.length) {
    throw new Error("No hay jugadores para elegir Impostor.");
  }
  const index = Math.floor(random() * memberIds.length);
  return memberIds[Math.min(index, memberIds.length - 1)]!;
}

/** Fisher–Yates shuffle for turn order. */
export function shuffleTurnOrder(
  memberIds: string[],
  random = Math.random,
): string[] {
  const arr = [...memberIds];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/** Impostor wins at 1v1 (exactly 2 living, including the impostor). */
export function isImpostorParity(
  livingMemberIds: readonly string[],
  impostorMemberId: string | null,
): boolean {
  if (!impostorMemberId) return false;
  if (livingMemberIds.length !== 2) return false;
  return livingMemberIds.includes(impostorMemberId);
}
