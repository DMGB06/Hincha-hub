export type SubmissionMode = "practice" | "daily";
export type MedalKey = "first_publish" | "daily_3_streak" | "score_1000";

export const SCORE_MEDAL_THRESHOLD = 1000;
export const DAILY_STREAK_MEDAL_THRESHOLD = 3;

export type DailyStreak = {
  dailyStreak: number;
  lastDailyDate: string | null;
};

export function xpForSubmission(mode: SubmissionMode): number {
  return mode === "daily" ? 25 : 10;
}

export function levelForXp(xp: number): number {
  return 1 + Math.floor(Math.max(0, xp) / 100);
}

export function progressionAfterSubmission(
  currentXp: number,
  mode: SubmissionMode,
) {
  const xp = Math.max(0, currentXp) + xpForSubmission(mode);
  return { xp, level: levelForXp(xp) };
}

function utcDayNumber(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("La fecha debe usar el formato YYYY-MM-DD.");
  }
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) {
    throw new Error("La fecha no es válida.");
  }
  return timestamp / 86_400_000;
}

export function updateDailyStreak(
  current: DailyStreak,
  challengeDate: string,
): DailyStreak {
  const nextDay = utcDayNumber(challengeDate);
  if (!current.lastDailyDate) {
    return { dailyStreak: 1, lastDailyDate: challengeDate };
  }

  const previousDay = utcDayNumber(current.lastDailyDate);
  if (nextDay === previousDay) return current;
  if (nextDay === previousDay + 1) {
    return {
      dailyStreak: current.dailyStreak + 1,
      lastDailyDate: challengeDate,
    };
  }
  return { dailyStreak: 1, lastDailyDate: challengeDate };
}

export function medalsAfterSubmission(
  earned: readonly MedalKey[],
  score: number,
  dailyStreak = 0,
): MedalKey[] {
  const medals = new Set<MedalKey>(earned);
  medals.add("first_publish");
  if (score >= SCORE_MEDAL_THRESHOLD) medals.add("score_1000");
  if (dailyStreak >= DAILY_STREAK_MEDAL_THRESHOLD) medals.add("daily_3_streak");
  return [...medals];
}
