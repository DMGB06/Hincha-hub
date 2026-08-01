import { randomUUID } from "crypto";
import {
  challengeDateInBogota,
  dailySeedHash,
  dailyTimezone,
  pickDailyGame,
} from "@/domain/solo/daily";
import {
  applyDifficultyMultiplier,
  dailyDifficultyPlan,
  parseDifficulty,
  pickByDifficulty,
  type Difficulty,
} from "@/domain/solo/difficulty";
import { ApiError } from "@/lib/api";
import { attachProfileSubmission } from "@/server/profile/service";
import { GAME_SESSION_KEYS, type GameSlug } from "@/server/solo/content";
import {
  GAME_REGISTRY,
  type PublicItem,
  type SubmittedAnswer,
} from "@/server/solo/registry";
import {
  PRACTICE_LIMIT_PER_HOUR,
  store,
  type SoloSession,
} from "@/server/store";

type ItemSelection =
  | { mode: "practice"; difficulty: Difficulty }
  | { mode: "daily" };

async function buildItems(
  gameSlug: GameSlug,
  seed: string,
  count: number,
  selection: ItemSelection,
): Promise<Partial<SoloSession>> {
  const def = GAME_REGISTRY[gameSlug];
  const pool = await def.getPool();
  if (!pool.length) {
    throw new ApiError("CONTENT_UNAVAILABLE", def.emptyMessage, 503);
  }
  const wanted = Math.max(1, count);
  // Daily: curva fácil → medio → difícil. Practice: todo en la banda elegida.
  const plan =
    selection.mode === "daily"
      ? dailyDifficultyPlan(wanted)
      : Array.from({ length: wanted }, () => selection.difficulty);
  const picked = pickByDifficulty(pool, seed, plan);
  if (selection.mode === "practice") {
    const off = picked.filter(
      (item) => (item.difficulty ?? "medio") !== selection.difficulty,
    ).length;
    if (off > 0) {
      console.warn(
        `[solo] ${gameSlug}: faltó contenido "${selection.difficulty}" (${off}/${picked.length} de otra banda)`,
      );
    }
  }
  const items = def.prepareItem
    ? picked.map((item) => def.prepareItem!(item, seed))
    : picked;
  return { [GAME_SESSION_KEYS[gameSlug]]: items } as Partial<SoloSession>;
}

function sessionItems(session: SoloSession): Array<{ id: string }> | undefined {
  const key = GAME_SESSION_KEYS[session.gameSlug];
  return (session as Record<string, unknown>)[key] as
    | Array<{ id: string }>
    | undefined;
}

function publicItems(session: SoloSession): PublicItem[] {
  const items = sessionItems(session);
  if (!items) return [];
  const def = GAME_REGISTRY[session.gameSlug];
  const ctx = { publicSeed: `${session.id}:${session.startedAt}` };
  return items.map((item) => def.toPublic(item, ctx));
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

export async function getDailyInfo(
  guestId: string,
  options: { includeBest?: boolean } = {},
) {
  const includeBest = options.includeBest !== false;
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
    bestScoreToday: includeBest
      ? await store.bestDailyScore(guestId, challengeDate)
      : null,
  };
}

export async function startPractice(
  guestId: string,
  gameSlugRaw: string,
  difficultyRaw?: unknown,
) {
  const difficulty =
    difficultyRaw === undefined ? "medio" : parseDifficulty(difficultyRaw);
  if (!difficulty) {
    throw new ApiError("VALIDATION", "Dificultad inválida.", 400);
  }
  const [entry, practiceCount] = await Promise.all([
    store.getGame(gameSlugRaw),
    store.countPracticeInLastHour(guestId),
  ]);
  if (!entry?.enabledSolo) {
    throw new ApiError("VALIDATION", "Juego no disponible.", 400);
  }
  if (practiceCount >= PRACTICE_LIMIT_PER_HOUR) {
    throw new ApiError(
      "PRACTICE_LIMIT",
      "Frená un toque: llegaste al límite de Practice por ahora.",
      429,
    );
  }
  const seed = `practice:${guestId}:${Date.now()}`;
  const built = await buildItems(entry.slug, seed, entry.itemsPerSession, {
    mode: "practice",
    difficulty,
  });
  const startedAt = Date.now();
  const session: SoloSession = {
    id: randomUUID(),
    guestId,
    mode: "practice",
    gameSlug: entry.slug,
    startedAt,
    endsAt: startedAt + entry.targetDurationSec * 1000,
    submitted: false,
    difficulty,
    ...built,
  };
  await store.createSession(session);
  return {
    sessionId: session.id,
    gameSlug: session.gameSlug,
    difficulty,
    endsAt: new Date(session.endsAt).toISOString(),
    items: publicItems(session),
  };
}

export async function startDaily(guestId: string) {
  const info = await getDailyInfo(guestId, { includeBest: false });
  const entry = await store.getGame(info.gameSlug);
  if (!entry) throw new ApiError("CONTENT_UNAVAILABLE", "Daily sin juego.", 503);
  const built = await buildItems(
    entry.slug,
    info.seedHash,
    entry.itemsPerSession,
    { mode: "daily" },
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
  answers: SubmittedAnswer[];
};

export async function submitSolo(guestId: string, body: SubmitBody) {
  const session = await store.getSession(body.sessionId);
  if (!session || session.guestId !== guestId) {
    throw new ApiError("SESSION_NOT_FOUND", "No encontramos esa partida.", 404);
  }
  if (session.submitted) {
    throw new ApiError("ALREADY_SUBMITTED", "Esta partida ya se envió.", 409);
  }

  const def = GAME_REGISTRY[session.gameSlug];
  const itemIds = new Set((sessionItems(session) ?? []).map((item) => item.id));
  const submittedIds = new Set<string>();
  for (const answer of body.answers) {
    if (!itemIds.has(answer.itemId) || submittedIds.has(answer.itemId)) {
      throw new ApiError("VALIDATION", "Las respuestas no son válidas.", 400);
    }
    submittedIds.add(answer.itemId);
    if (!def.isValidAnswer(answer)) {
      throw new ApiError("VALIDATION", "Las respuestas no son válidas.", 400);
    }
    if (answer.answerText && answer.answerText.length > 120) {
      throw new ApiError(
        "VALIDATION",
        "La respuesta es demasiado larga.",
        400,
      );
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
  const items = sessionItems(session);
  if (!items) {
    throw new ApiError("CONTENT_UNAVAILABLE", "Sesión inválida.", 503);
  }
  let result = def.score(
    items,
    body.answers,
    durationMs,
    entry.targetDurationSec,
  );
  // Multiplicador solo en practice y solo desde la sesión (el body no puede
  // influir). El daily no multiplica: todos juegan los mismos ítems.
  if (session.mode === "practice" && session.difficulty) {
    result = {
      ...result,
      score: applyDifficultyMultiplier(result.score, session.difficulty),
    };
  }

  const answerId = await store.saveSubmission(
    session,
    body.answers,
    result,
    durationMs,
  );
  const profile = await attachProfileSubmission({
    guestId,
    answerId,
    mode: session.mode,
    gameSlug: session.gameSlug,
    score: result.score,
    durationMs,
    ...(session.challengeDate
      ? { challengeDate: session.challengeDate }
      : {}),
  });

  const best =
    session.mode === "daily" && session.challengeDate
      ? await store.bestDailyScore(guestId, session.challengeDate)
      : result.score;

  return {
    score: result.score,
    durationMs,
    breakdown: { correct: result.correct, total: result.total },
    showSaveCta: profile === null,
    profileActive: profile !== null,
    profileAlias: profile?.alias ?? null,
    mode: session.mode,
    gameSlug: session.gameSlug,
    difficulty: session.difficulty ?? null,
    bestScoreToday: best,
  };
}
