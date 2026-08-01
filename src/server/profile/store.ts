import "server-only";
import type { MedalKey, SubmissionMode } from "@/domain/profile/progression";
import type { AvatarLook } from "@/domain/avatar";
import { ApiError } from "@/lib/api";
import { parseStoredAvatarLook } from "@/lib/avatar/resolveLook";
import { supabaseAdmin } from "@/server/db/supabase";
import type { GameSlug } from "@/server/solo/content";

export type Profile = {
  id: string;
  guestId: string;
  alias: string;
  avatarKey: string | null;
  avatarLook: AvatarLook | null;
  xp: number;
  level: number;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProfileDetails = Profile & {
  medals: Array<{ medalKey: MedalKey; earnedAt: string }>;
  streak: { dailyStreak: number; lastDailyDate: string | null };
};

type ProfileRow = {
  id: string;
  guest_id: string;
  alias: string;
  avatar_key: string | null;
  avatar_look?: unknown;
  xp: number;
  level: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

type ActivationRow = ProfileRow & { published_scores: number };

const PROFILE_SELECT =
  "id,guest_id,alias,avatar_key,avatar_look,xp,level,deleted_at,created_at,updated_at";

type DbError = {
  code?: string;
  message?: string;
  details?: string;
};

function databaseError(operation: string, error: unknown): never {
  console.error(`[supabase:${operation}]`, error);
  throw new Error("No se pudo acceder a la base de datos.");
}

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    guestId: row.guest_id,
    alias: row.alias,
    avatarKey: row.avatar_key,
    avatarLook: parseStoredAvatarLook(row.avatar_look ?? null),
    xp: row.xp,
    level: row.level,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function aliasTaken(): never {
  throw new ApiError("ALIAS_TAKEN", "Ese alias ya está en uso.", 409);
}

function profileAlreadyExists(): never {
  throw new ApiError(
    "PROFILE_ALREADY_EXISTS",
    "Este perfil local ya existe.",
    409,
  );
}

function uniqueProfileError(error: DbError): never {
  const description = `${error.message ?? ""} ${error.details ?? ""}`;
  if (description.includes("profiles_active_alias_unique")) aliasTaken();
  if (description.includes("profiles_guest_id_key")) profileAlreadyExists();
  databaseError("profile.unique", error);
}

function activationError(error: DbError): never {
  if (error.code === "HH001") profileAlreadyExists();
  if (error.code === "HH002") aliasTaken();
  if (error.code === "HH003") {
    throw new ApiError("VALIDATION", "La contraseña no es válida.", 400);
  }
  if (error.code === "23505") uniqueProfileError(error);
  databaseError("profile.activate", error);
}

export const profileStore = {
  async getProfileByGuestId(
    guestId: string,
    includeDeleted = false,
  ): Promise<Profile | null> {
    let query = supabaseAdmin
      .from("profiles")
      .select(PROFILE_SELECT)
      .eq("guest_id", guestId);
    if (!includeDeleted) query = query.is("deleted_at", null);
    const result = await query.maybeSingle();
    if (result.error) databaseError("profile.getByGuestId", result.error);
    return result.data ? mapProfile(result.data) : null;
  },

  async getProfileDetails(guestId: string): Promise<ProfileDetails | null> {
    // Un solo round-trip a Supabase (perfil + medallas + racha embebidas)
    // en vez de dos secuenciales: /api/me es el endpoint más golpeado.
    const result = await supabaseAdmin
      .from("profiles")
      .select(
        `${PROFILE_SELECT},profile_medals(medal_key,earned_at),profile_streaks(daily_streak,last_daily_date)`,
      )
      .eq("guest_id", guestId)
      .is("deleted_at", null)
      .maybeSingle();
    if (result.error) databaseError("profile.details", result.error);
    if (!result.data) return null;
    const row = result.data as ProfileRow & {
      profile_medals?: Array<{ medal_key: string; earned_at: string }> | null;
      profile_streaks?:
        | { daily_streak: number; last_daily_date: string | null }
        | Array<{ daily_streak: number; last_daily_date: string | null }>
        | null;
    };
    const streak = Array.isArray(row.profile_streaks)
      ? row.profile_streaks[0]
      : row.profile_streaks;
    const medals = [...(row.profile_medals ?? [])].sort((a, b) =>
      a.earned_at.localeCompare(b.earned_at),
    );
    return {
      ...mapProfile(row),
      medals: medals.map((m) => ({
        medalKey: m.medal_key as MedalKey,
        earnedAt: m.earned_at,
      })),
      streak: {
        dailyStreak: streak?.daily_streak ?? 0,
        lastDailyDate: streak?.last_daily_date ?? null,
      },
    };
  },

  /**
   * Crea el perfil y publica en la misma transacción los scores previos del
   * invitado, para que el flujo "jugué y después activé" entre al ranking.
   */
  async createProfile(
    guestId: string,
    alias: string,
    avatarKey: string | null,
    passwordHash: string,
  ): Promise<{ profile: Profile; publishedScores: number }> {
    const result = await supabaseAdmin.rpc("activate_profile", {
      p_guest_id: guestId,
      p_alias: alias,
      p_avatar_key: avatarKey,
      p_password_hash: passwordHash,
    });
    if (result.error) activationError(result.error);
    const row = (result.data as ActivationRow[] | null)?.[0];
    if (!row) {
      databaseError(
        "profile.activate",
        new Error("activate_profile no devolvió el perfil."),
      );
    }
    return {
      profile: mapProfile(row),
      publishedScores: row.published_scores,
    };
  },

  async getAuthByAlias(
    alias: string,
  ): Promise<{ profile: Profile; passwordHash: string } | null> {
    const escaped = alias.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
    const result = await supabaseAdmin
      .from("profiles")
      .select(`${PROFILE_SELECT},password_hash`)
      .ilike("alias", escaped)
      .is("deleted_at", null)
      .limit(2);
    if (result.error) databaseError("profile.getAuthByAlias", result.error);
    const rows = (result.data ?? []).filter(
      (row) => row.alias.toLowerCase() === alias.toLowerCase() && row.password_hash,
    );
    if (rows.length !== 1 || !rows[0].password_hash) return null;
    return {
      profile: mapProfile(rows[0]),
      passwordHash: rows[0].password_hash,
    };
  },

  /** True si hay un perfil activo con ese alias (case-insensitive). */
  async isAliasTaken(alias: string): Promise<boolean> {
    const escaped = alias
      .replace(/\\/g, "\\\\")
      .replace(/%/g, "\\%")
      .replace(/_/g, "\\_");
    const result = await supabaseAdmin
      .from("profiles")
      .select("alias")
      .ilike("alias", escaped)
      .is("deleted_at", null)
      .limit(5);
    if (result.error) databaseError("profile.isAliasTaken", result.error);
    return (result.data ?? []).some(
      (row) => row.alias.toLowerCase() === alias.toLowerCase(),
    );
  },

  async updateProfile(
    profileId: string,
    values: {
      alias?: string;
      avatarKey?: string | null;
      avatarLook?: AvatarLook | null;
    },
  ): Promise<Profile | null> {
    const update: {
      alias?: string;
      avatar_key?: string | null;
      avatar_look?: AvatarLook | null;
    } = {};
    if (values.alias !== undefined) update.alias = values.alias;
    if (values.avatarKey !== undefined) update.avatar_key = values.avatarKey;
    if (values.avatarLook !== undefined) update.avatar_look = values.avatarLook;
    const result = await supabaseAdmin
      .from("profiles")
      .update(update)
      .eq("id", profileId)
      .is("deleted_at", null)
      .select(PROFILE_SELECT)
      .maybeSingle();
    if (result.error?.code === "23505") uniqueProfileError(result.error);
    if (result.error) databaseError("profile.update", result.error);
    return result.data ? mapProfile(result.data) : null;
  },

  async deleteProfile(profileId: string): Promise<boolean> {
    const result = await supabaseAdmin.rpc("soft_delete_profile", {
      p_profile_id: profileId,
    });
    if (result.error) databaseError("profile.delete", result.error);
    return result.data === true;
  },

  async getHistory(guestId: string, limit: number) {
    const result = await supabaseAdmin
      .from("solo_answers")
      .select(
        "id,score,duration_ms,correct_count,total_count,created_at,solo_sessions!inner(mode,game_slug,challenge_date,started_at)",
      )
      .eq("solo_sessions.guest_id", guestId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (result.error) databaseError("profile.history", result.error);
    return (result.data ?? []).map((row) => {
      const session = Array.isArray(row.solo_sessions)
        ? row.solo_sessions[0]
        : row.solo_sessions;
      return {
        answerId: row.id,
        mode: session.mode as SubmissionMode,
        gameSlug: session.game_slug as GameSlug,
        challengeDate: session.challenge_date as string | null,
        score: row.score,
        durationMs: row.duration_ms,
        correct: row.correct_count,
        total: row.total_count,
        startedAt: session.started_at as string,
        submittedAt: row.created_at,
      };
    });
  },

  async listLeaderboard(gameSlug: GameSlug, limit: number) {
    const result = await supabaseAdmin
      .from("solo_leaderboard_entries")
      .select(
        "profile_id,best_score,duration_ms,updated_at,profiles!inner(alias,avatar_key,avatar_look,level,deleted_at)",
      )
      .eq("game_slug", gameSlug)
      .is("profiles.deleted_at", null)
      .order("best_score", { ascending: false })
      .order("duration_ms", { ascending: true })
      .limit(limit);
    if (result.error) databaseError("profile.leaderboard", result.error);
    return (result.data ?? []).map((row, index) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        rank: index + 1,
        profileId: row.profile_id,
        alias: profile.alias as string,
        avatarKey: profile.avatar_key as string | null,
        avatarLook: parseStoredAvatarLook(profile.avatar_look ?? null),
        level: profile.level as number,
        bestScore: row.best_score,
        durationMs: row.duration_ms,
        updatedAt: row.updated_at,
      };
    });
  },

  async attachSubmission(input: {
    guestId: string;
    answerId: string;
    mode: SubmissionMode;
    gameSlug: GameSlug;
    score: number;
    durationMs: number;
    challengeDate?: string;
  }): Promise<{ profileId: string; alias: string; xp: number; level: number } | null> {
    const result = await supabaseAdmin.rpc("apply_profile_submission", {
      p_guest_id: input.guestId,
      p_answer_id: input.answerId,
      p_mode: input.mode,
      p_game_slug: input.gameSlug,
      p_score: input.score,
      p_duration_ms: input.durationMs,
      p_challenge_date: input.challengeDate ?? null,
    });
    if (result.error) databaseError("profile.attachSubmission", result.error);
    const row = result.data?.[0];
    return row
      ? {
          profileId: row.profile_id,
          alias: row.alias,
          xp: row.xp,
          level: row.level,
        }
      : null;
  },
};
