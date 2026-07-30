import { randomUUID } from "crypto";
import { scoreEitherOrAnswers, toPublicEitherOr } from "@/domain/games/either-or";
import { scoreTriviaAnswers, toPublicTrivia } from "@/domain/games/trivia";
import {
  scoreClubDnaAnswer,
  toPublicClubDna,
} from "@/domain/games/club-dna";
import {
  challengeDateInBogota,
  dailySeedHash,
  dailyTimezone,
  pickDailyGame,
  pickIndices,
} from "@/domain/solo/daily";
import { ApiError } from "@/lib/api";
import type { GameSlug } from "@/server/solo/content";
import {
  PRACTICE_LIMIT_PER_HOUR,
  store,
  type SoloSession,
} from "@/server/store";

async function buildItems(gameSlug: GameSlug, seed: string, count: number) {
  if (gameSlug === "trivia_speed") {
    const pool = await store.getTriviaPool();
    if (!pool.length) throw new ApiError("CONTENT_UNAVAILABLE", "No hay trivia.", 503);
    const idxs = pickIndices(seed, pool.length, count);
    return { triviaItems: idxs.map((i) => pool[i]) };
  }
  if (gameSlug === "either_or") {
    const pool = await store.getEitherOrPool();
    if (!pool.length) {
      throw new ApiError("CONTENT_UNAVAILABLE", "No hay Este o Aquel.", 503);
    }
    const idxs = pickIndices(seed, pool.length, count);
    return { eitherItems: idxs.map((i) => pool[i]) };
  }
  const pool = await store.getClubDnaPool();
  if (!pool.length) {
    throw new ApiError("CONTENT_UNAVAILABLE", "No hay Club DNA.", 503);
  }
  const idxs = pickIndices(seed, pool.length, Math.max(1, count));
  return { clubDnaItems: idxs.map((i) => pool[i]) };
}

function publicItems(session: SoloSession) {
  if (session.gameSlug === "trivia_speed" && session.triviaItems) {
    return session.triviaItems.map(toPublicTrivia);
  }
  if (session.gameSlug === "either_or" && session.eitherItems) {
    return session.eitherItems.map(toPublicEitherOr);
  }
  if (session.clubDnaItems) {
    return session.clubDnaItems.map(toPublicClubDna);
  }
  return [];
}

export async function listCatalog() {
  const games = await store.listGames();
  return games.map(
    ({ slug, nameEs, descriptionEs, enabledSolo, targetDurationSec }) => ({
      slug,
      nameEs,
      descriptionEs,
      enabledSolo,
      targetDurationSec,
    }),
  );
}

export async function getDailyInfo(guestId: string) {
  const challengeDate = challengeDateInBogota();
  let challenge = await store.getDailyChallenge(challengeDate);
  if (!challenge) {
    const gameSlug = pickDailyGame(challengeDate);
    challenge = await store.createDailyChallenge({
      challengeDate,
      gameSlug,
      seedHash: dailySeedHash(challengeDate, gameSlug),
      timezone: dailyTimezone(),
    });
  }
  return {
    challengeDate: challenge.challengeDate,
    timezone: challenge.timezone,
    gameSlug: challenge.gameSlug,
    seedHash: challenge.seedHash,
    bestScoreToday: await store.bestDailyScore(guestId, challengeDate),
  };
}

export async function startPractice(guestId: string, gameSlugRaw: string) {
  const entry = await store.getGame(gameSlugRaw);
  if (!entry?.enabledSolo) {
    throw new ApiError("VALIDATION", "Juego no disponible.", 400);
  }
  if (
    (await store.countPracticeInLastHour(guestId)) >=
    PRACTICE_LIMIT_PER_HOUR
  ) {
    throw new ApiError(
      "PRACTICE_LIMIT",
      "Frená un toque: llegaste al límite de Practice por ahora.",
      429,
    );
  }
  const seed = `practice:${guestId}:${Date.now()}`;
  const built = await buildItems(entry.slug, seed, entry.itemsPerSession);
  const startedAt = Date.now();
  const session: SoloSession = {
    id: randomUUID(),
    guestId,
    mode: "practice",
    gameSlug: entry.slug,
    startedAt,
    endsAt: startedAt + entry.targetDurationSec * 1000,
    submitted: false,
    ...built,
  };
  await store.createSession(session);
  return {
    sessionId: session.id,
    gameSlug: session.gameSlug,
    endsAt: new Date(session.endsAt).toISOString(),
    items: publicItems(session),
  };
}

export async function startDaily(guestId: string) {
  const info = await getDailyInfo(guestId);
  const entry = await store.getGame(info.gameSlug);
  if (!entry) throw new ApiError("CONTENT_UNAVAILABLE", "Daily sin juego.", 503);
  const built = await buildItems(
    entry.slug,
    info.seedHash,
    entry.itemsPerSession,
  );
  const startedAt = Date.now();
  const session: SoloSession = {
    id: randomUUID(),
    guestId,
    mode: "daily",
    gameSlug: entry.slug,
    startedAt,
    endsAt: startedAt + entry.targetDurationSec * 1000,
    submitted: false,
    challengeDate: info.challengeDate,
    ...built,
  };
  await store.createSession(session);
  return {
    sessionId: session.id,
    gameSlug: session.gameSlug,
    challengeDate: info.challengeDate,
    endsAt: new Date(session.endsAt).toISOString(),
    items: publicItems(session),
  };
}

type SubmitBody = {
  sessionId: string;
  answers: Array<{
    itemId: string;
    choiceIndex?: number;
    choice?: "A" | "B";
    answerText?: string;
  }>;
};

export async function submitSolo(guestId: string, body: SubmitBody) {
  const session = await store.getSession(body.sessionId);
  if (!session || session.guestId !== guestId) {
    throw new ApiError("SESSION_NOT_FOUND", "No encontramos esa partida.", 404);
  }
  if (session.submitted) {
    throw new ApiError("ALREADY_SUBMITTED", "Esta partida ya se envió.", 409);
  }

  const itemIds = new Set(
    (
      session.triviaItems ??
      session.eitherItems ??
      session.clubDnaItems ??
      []
    ).map((item) => item.id),
  );
  const submittedIds = new Set<string>();
  for (const answer of body.answers) {
    if (!itemIds.has(answer.itemId) || submittedIds.has(answer.itemId)) {
      throw new ApiError("VALIDATION", "Las respuestas no son válidas.", 400);
    }
    submittedIds.add(answer.itemId);
    if (
      session.gameSlug === "trivia_speed" &&
      (!Number.isInteger(answer.choiceIndex) ||
        answer.choiceIndex === undefined ||
        answer.choiceIndex < 0 ||
        answer.choiceIndex > 3)
    ) {
      throw new ApiError("VALIDATION", "Las respuestas no son válidas.", 400);
    }
    if (
      session.gameSlug === "either_or" &&
      answer.choice !== "A" &&
      answer.choice !== "B"
    ) {
      throw new ApiError("VALIDATION", "Las respuestas no son válidas.", 400);
    }
    if (
      session.gameSlug === "club_dna" &&
      (!answer.answerText || !answer.answerText.trim())
    ) {
      throw new ApiError("VALIDATION", "Las respuestas no son válidas.", 400);
    }
  }

  const now = Date.now();
  // Permitimos submit un poco después del endsAt (gracia 2s) pero duration se capa
  const durationMs = Math.min(
    Math.max(now - session.startedAt, 0),
    session.endsAt - session.startedAt + 2000,
  );
  if (now > session.endsAt + 15_000) {
    throw new ApiError("TOO_LATE", "Se acabó el tiempo.", 409);
  }

  const entry = await store.getGame(session.gameSlug);
  if (!entry) {
    throw new ApiError("CONTENT_UNAVAILABLE", "Juego no disponible.", 503);
  }
  let result: { score: number; correct: number; total: number };

  if (session.gameSlug === "trivia_speed" && session.triviaItems) {
    result = scoreTriviaAnswers(
      session.triviaItems,
      body.answers.map((a) => ({
        itemId: a.itemId,
        choiceIndex: a.choiceIndex ?? -1,
      })),
      durationMs,
      entry.targetDurationSec,
    );
  } else if (session.gameSlug === "either_or" && session.eitherItems) {
    result = scoreEitherOrAnswers(
      session.eitherItems,
      body.answers
        .filter((a): a is typeof a & { choice: "A" | "B" } => a.choice === "A" || a.choice === "B")
        .map((a) => ({ itemId: a.itemId, choice: a.choice })),
      durationMs,
      entry.targetDurationSec,
    );
  } else if (session.gameSlug === "club_dna" && session.clubDnaItems?.[0]) {
    const puzzle = session.clubDnaItems[0];
    const answer = body.answers.find((a) => a.itemId === puzzle.id);
    result = scoreClubDnaAnswer(
      puzzle,
      answer?.answerText ?? "",
      durationMs,
      entry.targetDurationSec,
    );
  } else {
    throw new ApiError("CONTENT_UNAVAILABLE", "Sesión inválida.", 503);
  }

  await store.saveSubmission(session, body.answers, result, durationMs);

  const best =
    session.mode === "daily" && session.challengeDate
      ? await store.bestDailyScore(guestId, session.challengeDate)
      : result.score;

  return {
    score: result.score,
    durationMs,
    breakdown: { correct: result.correct, total: result.total },
    showSaveCta: true,
    mode: session.mode,
    gameSlug: session.gameSlug,
    bestScoreToday: best,
  };
}
