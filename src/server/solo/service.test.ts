import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import type { EitherOrItem } from "@/domain/games/either-or";
import type { TriviaQuestion } from "@/domain/games/trivia";
import type { GameRecord, SoloSession } from "@/server/store";

const triviaPool: TriviaQuestion[] = Array.from({ length: 10 }, (_, i) => ({
  id: `tr${i}`,
  prompt: `P${i}`,
  choices: ["a", "b", "c", "d"] as [string, string, string, string],
  correctIndex: (i % 4) as 0 | 1 | 2 | 3,
}));

const eitherPool: EitherOrItem[] = Array.from({ length: 10 }, (_, i) => ({
  id: `eo${i}`,
  prompt: `E${i}`,
  optionA: "A",
  optionB: "B",
  correct: i % 2 === 0 ? ("A" as const) : ("B" as const),
}));

const triviaGame: GameRecord = {
  slug: "trivia_speed",
  nameEs: "Trivia Speed",
  descriptionEs: "desc",
  enabledSolo: true,
  targetDurationSec: 45,
  itemsPerSession: 8,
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
  upsertGuest: vi.fn(),
};

const attachProfileSubmissionMock = vi.fn();

vi.mock("@/server/store", () => ({
  PRACTICE_LIMIT_PER_HOUR: 20,
  store: storeMock,
}));

vi.mock("@/server/profile/service", () => ({
  attachProfileSubmission: attachProfileSubmissionMock,
}));

const {
  getDailyInfo,
  listCatalog,
  startDaily,
  startPractice,
  submitSolo,
} = await import("@/server/solo/service");

describe("solo service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeMock.listGames.mockResolvedValue([triviaGame, eitherGame]);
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
    attachProfileSubmissionMock.mockResolvedValue(null);
    storeMock.getDailyChallenge.mockResolvedValue(null);
    storeMock.createDailyChallenge.mockImplementation(async (c) => c);
  });

  it("listCatalog proyecta juegos", async () => {
    const games = await listCatalog();
    expect(games).toHaveLength(2);
    expect(games[0]).toMatchObject({
      slug: "trivia_speed",
      enabledSolo: true,
      targetDurationSec: 45,
    });
  });

  it("getDailyInfo crea challenge si no existe", async () => {
    const info = await getDailyInfo("guest-1");
    expect(info.challengeDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect([
      "trivia_speed",
      "either_or",
      "club_dna",
      "mito_verdad",
      "detective_cifras",
      "fut_anagrama",
      "apodos_cruzados",
      "doble_condicion",
      "mas_menos",
      "memoria_flash",
      "quien_soy",
    ]).toContain(info.gameSlug);
    expect(info.seedHash.length).toBeGreaterThanOrEqual(8);
    expect(storeMock.createDailyChallenge).toHaveBeenCalledOnce();
  });

  it("getDailyInfo reusa challenge existente", async () => {
    storeMock.getDailyChallenge.mockResolvedValue({
      challengeDate: "2026-07-29",
      gameSlug: "trivia_speed",
      seedHash: "abcdef12",
      timezone: "America/Bogota",
    });
    const info = await getDailyInfo("guest-1");
    expect(info.gameSlug).toBe("trivia_speed");
    expect(storeMock.createDailyChallenge).not.toHaveBeenCalled();
  });

  it("startPractice inicia trivia y oculta respuestas", async () => {
    const session = await startPractice("guest-1", "trivia_speed");
    expect(session.gameSlug).toBe("trivia_speed");
    expect(session.items).toHaveLength(8);
    expect(session.items[0]).not.toHaveProperty("correctIndex");
    expect(storeMock.createSession).toHaveBeenCalledOnce();
  });

  it("startPractice respeta soft limit", async () => {
    storeMock.countPracticeInLastHour.mockResolvedValue(20);
    await expect(startPractice("guest-1", "trivia_speed")).rejects.toMatchObject(
      {
        code: "PRACTICE_LIMIT",
        status: 429,
      },
    );
  });

  it("startPractice rechaza juego inválido", async () => {
    await expect(startPractice("guest-1", "nope")).rejects.toBeInstanceOf(
      ApiError,
    );
  });

  it("startDaily es determinista para la misma fecha", async () => {
    storeMock.getDailyChallenge.mockResolvedValue({
      challengeDate: "2026-07-29",
      gameSlug: "either_or",
      seedHash: "seedhash1",
      timezone: "America/Bogota",
    });
    const a = await startDaily("guest-a");
    const b = await startDaily("guest-b");
    expect(a.gameSlug).toBe("either_or");
    expect(b.gameSlug).toBe("either_or");
    expect(a.items.map((i) => i.id)).toEqual(b.items.map((i) => i.id));
    expect(a.items[0]).not.toHaveProperty("correct");
  });

  it("submitSolo puntúa trivia válida", async () => {
    const now = Date.now();
    const session: SoloSession = {
      id: "sess-1",
      guestId: "guest-1",
      mode: "practice",
      gameSlug: "trivia_speed",
      startedAt: now - 5_000,
      endsAt: now + 40_000,
      submitted: false,
      triviaItems: triviaPool.slice(0, 2),
    };
    storeMock.getSession.mockResolvedValue(session);

    const result = await submitSolo("guest-1", {
      sessionId: "sess-1",
      answers: [
        { itemId: "tr0", choiceIndex: triviaPool[0].correctIndex },
        { itemId: "tr1", choiceIndex: triviaPool[1].correctIndex },
      ],
    });

    expect(result.breakdown).toEqual({ correct: 2, total: 2 });
    expect(result.score).toBeGreaterThan(0);
    expect(result.showSaveCta).toBe(true);
    expect(storeMock.saveSubmission).toHaveBeenCalledOnce();
    expect(attachProfileSubmissionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        guestId: "guest-1",
        answerId: "answer-1",
        mode: "practice",
      }),
    );
  });

  it("submitSolo oculta el CTA para un perfil activo", async () => {
    const now = Date.now();
    storeMock.getSession.mockResolvedValue({
      id: "sess-profile",
      guestId: "guest-1",
      mode: "practice",
      gameSlug: "trivia_speed",
      startedAt: now - 1_000,
      endsAt: now + 40_000,
      submitted: false,
      triviaItems: triviaPool.slice(0, 1),
    } satisfies SoloSession);
    attachProfileSubmissionMock.mockResolvedValue({
      profileId: "profile-1",
      alias: "Golazo",
      xp: 10,
      level: 1,
    });

    const result = await submitSolo("guest-1", {
      sessionId: "sess-profile",
      answers: [
        { itemId: "tr0", choiceIndex: triviaPool[0].correctIndex },
      ],
    });

    expect(result).toMatchObject({
      showSaveCta: false,
      profileActive: true,
      profileAlias: "Golazo",
    });
  });

  it("submitSolo rechaza item inválido", async () => {
    const now = Date.now();
    storeMock.getSession.mockResolvedValue({
      id: "sess-1",
      guestId: "guest-1",
      mode: "practice",
      gameSlug: "trivia_speed",
      startedAt: now - 1_000,
      endsAt: now + 40_000,
      submitted: false,
      triviaItems: triviaPool.slice(0, 2),
    } satisfies SoloSession);

    await expect(
      submitSolo("guest-1", {
        sessionId: "sess-1",
        answers: [{ itemId: "ghost", choiceIndex: 0 }],
      }),
    ).rejects.toMatchObject({ code: "VALIDATION", status: 400 });
  });

  it("submitSolo rechaza duplicados", async () => {
    const now = Date.now();
    storeMock.getSession.mockResolvedValue({
      id: "sess-1",
      guestId: "guest-1",
      mode: "practice",
      gameSlug: "trivia_speed",
      startedAt: now - 1_000,
      endsAt: now + 40_000,
      submitted: false,
      triviaItems: triviaPool.slice(0, 2),
    } satisfies SoloSession);

    await expect(
      submitSolo("guest-1", {
        sessionId: "sess-1",
        answers: [
          { itemId: "tr0", choiceIndex: 0 },
          { itemId: "tr0", choiceIndex: 1 },
        ],
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("submitSolo rechaza tarde", async () => {
    const now = Date.now();
    storeMock.getSession.mockResolvedValue({
      id: "sess-1",
      guestId: "guest-1",
      mode: "practice",
      gameSlug: "trivia_speed",
      startedAt: now - 80_000,
      endsAt: now - 20_000,
      submitted: false,
      triviaItems: triviaPool.slice(0, 1),
    } satisfies SoloSession);

    await expect(
      submitSolo("guest-1", {
        sessionId: "sess-1",
        answers: [{ itemId: "tr0", choiceIndex: 0 }],
      }),
    ).rejects.toMatchObject({ code: "TOO_LATE", status: 409 });
  });

  it("submitSolo rechaza sesión ajena", async () => {
    storeMock.getSession.mockResolvedValue({
      id: "sess-1",
      guestId: "otro",
      mode: "practice",
      gameSlug: "trivia_speed",
      startedAt: Date.now(),
      endsAt: Date.now() + 10_000,
      submitted: false,
      triviaItems: triviaPool.slice(0, 1),
    } satisfies SoloSession);

    await expect(
      submitSolo("guest-1", {
        sessionId: "sess-1",
        answers: [{ itemId: "tr0", choiceIndex: 0 }],
      }),
    ).rejects.toMatchObject({ code: "SESSION_NOT_FOUND", status: 404 });
  });

  it("submitSolo rechaza ya enviada", async () => {
    storeMock.getSession.mockResolvedValue({
      id: "sess-1",
      guestId: "guest-1",
      mode: "practice",
      gameSlug: "trivia_speed",
      startedAt: Date.now(),
      endsAt: Date.now() + 10_000,
      submitted: true,
      triviaItems: triviaPool.slice(0, 1),
    } satisfies SoloSession);

    await expect(
      submitSolo("guest-1", {
        sessionId: "sess-1",
        answers: [{ itemId: "tr0", choiceIndex: 0 }],
      }),
    ).rejects.toMatchObject({ code: "ALREADY_SUBMITTED", status: 409 });
  });

  it("submitSolo puntúa either-or", async () => {
    const now = Date.now();
    storeMock.getSession.mockResolvedValue({
      id: "sess-2",
      guestId: "guest-1",
      mode: "daily",
      gameSlug: "either_or",
      challengeDate: "2026-07-29",
      startedAt: now - 2_000,
      endsAt: now + 30_000,
      submitted: false,
      eitherItems: eitherPool.slice(0, 2),
    } satisfies SoloSession);
    storeMock.bestDailyScore.mockResolvedValue(180);

    const result = await submitSolo("guest-1", {
      sessionId: "sess-2",
      answers: [
        { itemId: "eo0", choice: eitherPool[0].correct },
        { itemId: "eo1", choice: eitherPool[1].correct },
      ],
    });

    expect(result.mode).toBe("daily");
    expect(result.breakdown.correct).toBe(2);
    expect(result.bestScoreToday).toBe(180);
  });
});
