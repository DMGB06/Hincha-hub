import { beforeEach, describe, expect, it, vi } from "vitest";
import { scoreTriviaAnswers, type TriviaQuestion } from "@/domain/games/trivia";
import type { EitherOrItem } from "@/domain/games/either-or";
import type { GameRecord, SoloSession } from "@/server/store";

// 4 fácil + 4 medio + 4 difícil por juego, para poder exigir banda exacta.
const triviaPool: TriviaQuestion[] = (
  ["facil", "medio", "dificil"] as const
).flatMap((difficulty, band) =>
  Array.from({ length: 4 }, (_, i) => ({
    id: `tr-${difficulty}-${i}`,
    prompt: `P${band}${i}`,
    choices: ["a", "b", "c", "d"] as [string, string, string, string],
    correctIndex: (i % 4) as 0 | 1 | 2 | 3,
    difficulty,
  })),
);

const eitherPool: EitherOrItem[] = (
  ["facil", "medio", "dificil"] as const
).flatMap((difficulty, band) =>
  Array.from({ length: 4 }, (_, i) => ({
    id: `eo-${difficulty}-${i}`,
    prompt: `E${band}${i}`,
    optionA: "A",
    optionB: "B",
    correct: i % 2 === 0 ? ("A" as const) : ("B" as const),
    difficulty,
  })),
);

const triviaGame: GameRecord = {
  slug: "trivia_speed",
  nameEs: "Trivia Speed",
  descriptionEs: "desc",
  enabledSolo: true,
  targetDurationSec: 45,
  itemsPerSession: 4,
};

const eitherGame: GameRecord = {
  slug: "either_or",
  nameEs: "Este o Aquel",
  descriptionEs: "desc",
  enabledSolo: true,
  targetDurationSec: 40,
  itemsPerSession: 8,
};

const storeMock = {
  listGames: vi.fn(),
  getGame: vi.fn(),
  getTriviaPool: vi.fn(),
  getEitherOrPool: vi.fn(),
  getDailyChallenge: vi.fn(),
  createDailyChallenge: vi.fn(),
  createSession: vi.fn(),
  getSession: vi.fn(),
  saveSubmission: vi.fn(),
  bestDailyScore: vi.fn(),
  countPracticeInLastHour: vi.fn(),
};

vi.mock("@/server/store", () => ({
  PRACTICE_LIMIT_PER_HOUR: 20,
  store: storeMock,
}));

vi.mock("@/server/profile/service", () => ({
  attachProfileSubmission: vi.fn().mockResolvedValue(null),
}));

const { startDaily, startPractice, submitSolo } = await import(
  "@/server/solo/service"
);

function makeSession(
  overrides: Partial<SoloSession> & Pick<SoloSession, "gameSlug">,
): SoloSession {
  const now = Date.now();
  return {
    id: "sess-1",
    guestId: "guest-1",
    mode: "practice",
    startedAt: now - 5_000,
    endsAt: now + 40_000,
    submitted: false,
    ...overrides,
  };
}

describe("solo service — dificultad", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeMock.getGame.mockImplementation(async (slug: string) => {
      if (slug === "trivia_speed") return triviaGame;
      if (slug === "either_or") return eitherGame;
      return null;
    });
    storeMock.getTriviaPool.mockResolvedValue(triviaPool);
    storeMock.getEitherOrPool.mockResolvedValue(eitherPool);
    storeMock.countPracticeInLastHour.mockResolvedValue(0);
    storeMock.bestDailyScore.mockResolvedValue(null);
    storeMock.createSession.mockResolvedValue(undefined);
    storeMock.saveSubmission.mockResolvedValue("answer-1");
  });

  it("startPractice sin dificultad usa medio y la persiste en la sesión", async () => {
    const res = await startPractice("guest-1", "trivia_speed");
    expect(res.difficulty).toBe("medio");
    expect(storeMock.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ difficulty: "medio" }),
    );
  });

  it("startPractice rechaza dificultad inválida", async () => {
    await expect(
      startPractice("guest-1", "trivia_speed", "imposible"),
    ).rejects.toMatchObject({ code: "VALIDATION", status: 400 });
  });

  it("startPractice en difícil elige solo ítems de esa banda", async () => {
    const res = await startPractice("guest-1", "trivia_speed", "dificil");
    expect(res.items).toHaveLength(4);
    expect(res.items.every((i) => i.id.startsWith("tr-dificil-"))).toBe(true);
  });

  it("el daily arma curva fácil → medio → difícil", async () => {
    storeMock.getDailyChallenge.mockResolvedValue({
      challengeDate: "2026-07-31",
      gameSlug: "either_or",
      seedHash: "seedhash1",
      timezone: "America/Bogota",
    });
    const res = await startDaily("guest-1");
    // plan(8) = 3 fácil, 3 medio, 2 difícil, en ese orden
    const bands = res.items.map((i) => i.id.split("-")[1]);
    expect(bands).toEqual([
      "facil",
      "facil",
      "facil",
      "medio",
      "medio",
      "medio",
      "dificil",
      "dificil",
    ]);
    // sin dificultad de sesión (no hay multiplicador en daily)
    expect(storeMock.createSession).toHaveBeenCalledWith(
      expect.not.objectContaining({ difficulty: expect.anything() }),
    );
  });

  it("submit en practice multiplica el score según la dificultad de la sesión", async () => {
    const items = triviaPool.slice(8, 10); // dos difíciles
    storeMock.getSession.mockResolvedValue(
      makeSession({
        gameSlug: "trivia_speed",
        difficulty: "dificil",
        triviaItems: items,
      }),
    );
    const answers = items.map((it) => ({
      itemId: it.id,
      choiceIndex: it.correctIndex as number,
    }));
    const result = await submitSolo("guest-1", { sessionId: "sess-1", answers });
    const base = scoreTriviaAnswers(items, answers, result.durationMs, 45).score;
    expect(result.score).toBe(Math.round(base * 1.5));
    expect(result.difficulty).toBe("dificil");
  });

  it("fácil paga ×1 y el body no puede inyectar otra dificultad", async () => {
    const items = triviaPool.slice(0, 2);
    storeMock.getSession.mockResolvedValue(
      makeSession({
        gameSlug: "trivia_speed",
        difficulty: "facil",
        triviaItems: items,
      }),
    );
    const answers = items.map((it) => ({
      itemId: it.id,
      choiceIndex: it.correctIndex as number,
    }));
    const body = {
      sessionId: "sess-1",
      answers,
      difficulty: "dificil", // campo forjado: debe ignorarse
    } as unknown as Parameters<typeof submitSolo>[1];
    const result = await submitSolo("guest-1", body);
    const base = scoreTriviaAnswers(items, answers, result.durationMs, 45).score;
    expect(result.score).toBe(base);
    expect(result.difficulty).toBe("facil");
  });

  it("sesiones daily y sesiones viejas (sin difficulty) no multiplican", async () => {
    const items = triviaPool.slice(4, 6);
    storeMock.getSession.mockResolvedValue(
      makeSession({
        gameSlug: "trivia_speed",
        mode: "daily",
        challengeDate: "2026-07-31",
        triviaItems: items,
      }),
    );
    const answers = items.map((it) => ({
      itemId: it.id,
      choiceIndex: it.correctIndex as number,
    }));
    const result = await submitSolo("guest-1", { sessionId: "sess-1", answers });
    const base = scoreTriviaAnswers(items, answers, result.durationMs, 45).score;
    expect(result.score).toBe(base);
    expect(result.difficulty).toBeNull();
  });
});
