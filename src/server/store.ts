import type { EitherOrItem } from "@/domain/games/either-or";
import type { TriviaQuestion } from "@/domain/games/trivia";
import type { ClubDnaPuzzle } from "@/domain/games/club-dna";
import { ApiError } from "@/lib/api";
import { supabaseAdmin } from "@/server/db/supabase";
import type { GameSlug } from "@/server/solo/content";

export type GuestRecord = {
  id: string;
  nick: string | null;
  createdAt: string;
  lastSeenAt: string;
};

export type SoloSession = {
  id: string;
  guestId: string;
  mode: "practice" | "daily";
  gameSlug: GameSlug;
  startedAt: number;
  endsAt: number;
  submitted: boolean;
  challengeDate?: string;
  triviaItems?: TriviaQuestion[];
  eitherItems?: EitherOrItem[];
  clubDnaItems?: ClubDnaPuzzle[];
};

export type SoloScoreRow = {
  id: string;
  guestId: string;
  mode: "practice" | "daily";
  gameSlug: GameSlug;
  score: number;
  durationMs: number;
  correct: number;
  total: number;
  challengeDate?: string;
  createdAt: string;
};

export type GameRecord = {
  slug: GameSlug;
  nameEs: string;
  descriptionEs: string;
  enabledSolo: boolean;
  targetDurationSec: number;
  itemsPerSession: number;
};

export type DailyChallengeRecord = {
  challengeDate: string;
  gameSlug: GameSlug;
  seedHash: string;
  timezone: string;
};

function databaseError(operation: string, error: unknown): never {
  console.error(`[supabase:${operation}]`, error);
  throw new Error("No se pudo acceder a la base de datos.");
}

function asGameSlug(value: string): GameSlug {
  if (
    value === "trivia_speed" ||
    value === "either_or" ||
    value === "club_dna"
  ) {
    return value;
  }
  throw new Error(`Juego desconocido en la base de datos: ${value}`);
}

function mapGame(row: {
  slug: string;
  name_es: string;
  description_es: string;
  enabled_solo: boolean;
  target_duration_sec: number;
  items_per_session: number;
}): GameRecord {
  return {
    slug: asGameSlug(row.slug),
    nameEs: row.name_es,
    descriptionEs: row.description_es,
    enabledSolo: row.enabled_solo,
    targetDurationSec: row.target_duration_sec,
    itemsPerSession: row.items_per_session,
  };
}

async function bestDailyScore(
  guestId: string,
  challengeDate: string,
): Promise<number | null> {
  const sessionsResult = await supabaseAdmin
    .from("solo_sessions")
    .select("id")
    .eq("guest_id", guestId)
    .eq("mode", "daily")
    .eq("challenge_date", challengeDate);
  if (sessionsResult.error) {
    databaseError("bestDailyScore.sessions", sessionsResult.error);
  }
  const sessionIds = (sessionsResult.data ?? []).map((row) => row.id);
  if (!sessionIds.length) return null;

  const scoreResult = await supabaseAdmin
    .from("solo_answers")
    .select("score")
    .in("session_id", sessionIds)
    .order("score", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (scoreResult.error) {
    databaseError("bestDailyScore.answers", scoreResult.error);
  }
  return scoreResult.data?.score ?? null;
}

export const store = {
  async upsertGuest(id: string, nick?: string | null): Promise<GuestRecord> {
    const now = new Date().toISOString();
    const values: { id: string; last_seen_at: string; nick?: string | null } = {
      id,
      last_seen_at: now,
    };
    if (nick !== undefined) values.nick = nick;

    const result = await supabaseAdmin
      .from("guest_sessions")
      .upsert(values, { onConflict: "id" })
      .select("id,nick,created_at,last_seen_at")
      .single();
    if (result.error) {
      databaseError("upsertGuest", result.error);
    }
    return {
      id: result.data.id,
      nick: result.data.nick,
      createdAt: result.data.created_at,
      lastSeenAt: result.data.last_seen_at,
    };
  },

  async listGames(): Promise<GameRecord[]> {
    const result = await supabaseAdmin
      .from("games")
      .select(
        "slug,name_es,description_es,enabled_solo,target_duration_sec,items_per_session",
      )
      .order("created_at");
    if (result.error) databaseError("listGames", result.error);
    return (result.data ?? []).map(mapGame);
  },

  async getGame(slug: string): Promise<GameRecord | null> {
    const result = await supabaseAdmin
      .from("games")
      .select(
        "slug,name_es,description_es,enabled_solo,target_duration_sec,items_per_session",
      )
      .eq("slug", slug)
      .maybeSingle();
    if (result.error) databaseError("getGame", result.error);
    return result.data ? mapGame(result.data) : null;
  },

  async getTriviaPool(): Promise<TriviaQuestion[]> {
    const result = await supabaseAdmin
      .from("trivia_questions")
      .select("id,prompt,choices,correct_index")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getTriviaPool", result.error);
    return (result.data ?? []).map((row) => {
      const choices = row.choices;
      if (
        !Array.isArray(choices) ||
        choices.length !== 4 ||
        !choices.every((choice) => typeof choice === "string") ||
        ![0, 1, 2, 3].includes(row.correct_index)
      ) {
        throw new Error(`Trivia inválida en la base de datos: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        choices: choices as [string, string, string, string],
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
      };
    });
  },

  async getEitherOrPool(): Promise<EitherOrItem[]> {
    const result = await supabaseAdmin
      .from("either_or_questions")
      .select("id,prompt,option_a,option_b,correct,fact_note")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getEitherOrPool", result.error);
    return (result.data ?? []).map((row) => ({
      id: row.id,
      prompt: row.prompt,
      optionA: row.option_a,
      optionB: row.option_b,
      correct: row.correct as "A" | "B",
      ...(row.fact_note ? { factNote: row.fact_note } : {}),
    }));
  },

  async getClubDnaPool(): Promise<ClubDnaPuzzle[]> {
    const result = await supabaseAdmin
      .from("content_club_dna")
      .select("id,names,puzzle_type,answer,accepted_aliases")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getClubDnaPool", result.error);
    return (result.data ?? []).map((row) => {
      const names = row.names;
      if (!Array.isArray(names) || names.length !== 4) {
        throw new Error(`Club DNA inválido: ${row.id}`);
      }
      const aliases = Array.isArray(row.accepted_aliases)
        ? (row.accepted_aliases as string[])
        : [];
      return {
        id: row.id,
        names: names as [string, string, string, string],
        puzzleType: row.puzzle_type as "who_out" | "what_links",
        answer: row.answer,
        acceptedAliases: aliases,
      };
    });
  },

  async getDailyChallenge(
    challengeDate: string,
  ): Promise<DailyChallengeRecord | null> {
    const result = await supabaseAdmin
      .from("daily_challenges")
      .select("challenge_date,game_slug,seed_hash,timezone")
      .eq("challenge_date", challengeDate)
      .maybeSingle();
    if (result.error) databaseError("getDailyChallenge", result.error);
    if (!result.data) return null;
    return {
      challengeDate: result.data.challenge_date,
      gameSlug: asGameSlug(result.data.game_slug),
      seedHash: result.data.seed_hash,
      timezone: result.data.timezone,
    };
  },

  async createDailyChallenge(
    challenge: DailyChallengeRecord,
  ): Promise<DailyChallengeRecord> {
    const result = await supabaseAdmin
      .from("daily_challenges")
      .insert({
        challenge_date: challenge.challengeDate,
        game_slug: challenge.gameSlug,
        seed_hash: challenge.seedHash,
        timezone: challenge.timezone,
      })
      .select("challenge_date,game_slug,seed_hash,timezone")
      .single();
    if (result.error?.code === "23505") {
      const existing = await this.getDailyChallenge(challenge.challengeDate);
      if (existing) return existing;
    }
    if (result.error) databaseError("createDailyChallenge", result.error);
    return {
      challengeDate: result.data.challenge_date,
      gameSlug: asGameSlug(result.data.game_slug),
      seedHash: result.data.seed_hash,
      timezone: result.data.timezone,
    };
  },

  async createSession(session: SoloSession): Promise<void> {
    const contentSnapshot =
      session.gameSlug === "trivia_speed"
        ? session.triviaItems
        : session.gameSlug === "either_or"
          ? session.eitherItems
          : session.clubDnaItems;
    const result = await supabaseAdmin.from("solo_sessions").insert({
      id: session.id,
      guest_id: session.guestId,
      mode: session.mode,
      game_slug: session.gameSlug,
      challenge_date: session.challengeDate ?? null,
      content_snapshot: contentSnapshot ?? [],
      started_at: new Date(session.startedAt).toISOString(),
      ends_at: new Date(session.endsAt).toISOString(),
    });
    if (result.error) databaseError("createSession", result.error);
  },

  async getSession(id: string): Promise<SoloSession | null> {
    const result = await supabaseAdmin
      .from("solo_sessions")
      .select(
        "id,guest_id,mode,game_slug,challenge_date,content_snapshot,started_at,ends_at,submitted",
      )
      .eq("id", id)
      .maybeSingle();
    if (result.error) databaseError("getSession", result.error);
    if (!result.data) return null;

    const gameSlug = asGameSlug(result.data.game_slug);
    const content = result.data.content_snapshot;
    if (!Array.isArray(content)) {
      throw new Error("La sesión tiene contenido inválido.");
    }
    return {
      id: result.data.id,
      guestId: result.data.guest_id,
      mode: result.data.mode as "practice" | "daily",
      gameSlug,
      startedAt: new Date(result.data.started_at).getTime(),
      endsAt: new Date(result.data.ends_at).getTime(),
      submitted: result.data.submitted,
      ...(result.data.challenge_date
        ? { challengeDate: result.data.challenge_date }
        : {}),
      ...(gameSlug === "trivia_speed"
        ? { triviaItems: content as TriviaQuestion[] }
        : gameSlug === "either_or"
          ? { eitherItems: content as EitherOrItem[] }
          : { clubDnaItems: content as ClubDnaPuzzle[] }),
    };
  },

  async saveSubmission(
    session: SoloSession,
    answers: unknown[],
    result: { score: number; correct: number; total: number },
    durationMs: number,
  ): Promise<void> {
    const insertResult = await supabaseAdmin.from("solo_answers").insert({
      session_id: session.id,
      answers,
      score: result.score,
      duration_ms: durationMs,
      correct_count: result.correct,
      total_count: result.total,
    });
    if (insertResult.error?.code === "23505") {
      throw new ApiError(
        "ALREADY_SUBMITTED",
        "Esta partida ya se envió.",
        409,
      );
    }
    if (insertResult.error) {
      databaseError("saveSubmission.answer", insertResult.error);
    }

    const updateResult = await supabaseAdmin
      .from("solo_sessions")
      .update({
        submitted: true,
        submitted_at: new Date().toISOString(),
      })
      .eq("id", session.id)
      .eq("submitted", false);
    if (updateResult.error) {
      databaseError("saveSubmission.session", updateResult.error);
    }
  },

  async bestDailyScore(
    guestId: string,
    challengeDate: string,
  ): Promise<number | null> {
    return bestDailyScore(guestId, challengeDate);
  },

  async countPracticeInLastHour(guestId: string): Promise<number> {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const result = await supabaseAdmin
      .from("solo_sessions")
      .select("id", { count: "exact", head: true })
      .eq("guest_id", guestId)
      .eq("mode", "practice")
      .gte("started_at", since);
    if (result.error) {
      databaseError("countPracticeInLastHour", result.error);
    }
    return result.count ?? 0;
  },
};

export const PRACTICE_LIMIT_PER_HOUR = 20;
