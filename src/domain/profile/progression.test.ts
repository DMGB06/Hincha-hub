import { describe, expect, it } from "vitest";
import {
  levelForXp,
  medalsAfterSubmission,
  progressionAfterSubmission,
  updateDailyStreak,
  xpForSubmission,
} from "@/domain/profile/progression";

describe("profile progression", () => {
  it("otorga XP por modo y calcula niveles", () => {
    expect(xpForSubmission("practice")).toBe(10);
    expect(xpForSubmission("daily")).toBe(25);
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(progressionAfterSubmission(90, "practice")).toEqual({
      xp: 100,
      level: 2,
    });
  });

  it("mantiene el streak para el mismo día", () => {
    const streak = { dailyStreak: 3, lastDailyDate: "2026-07-30" };
    expect(updateDailyStreak(streak, "2026-07-30")).toBe(streak);
  });

  it("incrementa en una fecha consecutiva", () => {
    expect(
      updateDailyStreak(
        { dailyStreak: 3, lastDailyDate: "2026-07-30" },
        "2026-07-31",
      ),
    ).toEqual({ dailyStreak: 4, lastDailyDate: "2026-07-31" });
  });

  it("inicia o reinicia el streak ante un salto", () => {
    expect(
      updateDailyStreak(
        { dailyStreak: 0, lastDailyDate: null },
        "2026-07-30",
      ),
    ).toEqual({ dailyStreak: 1, lastDailyDate: "2026-07-30" });
    expect(
      updateDailyStreak(
        { dailyStreak: 8, lastDailyDate: "2026-07-20" },
        "2026-07-30",
      ),
    ).toEqual({ dailyStreak: 1, lastDailyDate: "2026-07-30" });
  });

  it("rechaza fechas inválidas", () => {
    expect(() =>
      updateDailyStreak(
        { dailyStreak: 1, lastDailyDate: "2026-07-30" },
        "2026-02-30",
      ),
    ).toThrow();
  });

  it("entrega medallas sin duplicarlas", () => {
    expect(medalsAfterSubmission([], 999)).toEqual(["first_publish"]);
    expect(medalsAfterSubmission(["first_publish"], 1000)).toEqual([
      "first_publish",
      "score_1000",
    ]);
    expect(
      medalsAfterSubmission(["score_1000", "first_publish"], 1200),
    ).toEqual(["score_1000", "first_publish"]);
  });

  it("otorga daily_3_streak recién a la tercera fecha", () => {
    expect(medalsAfterSubmission([], 100, 2)).toEqual(["first_publish"]);
    expect(medalsAfterSubmission([], 100, 3)).toEqual([
      "first_publish",
      "daily_3_streak",
    ]);
    expect(medalsAfterSubmission(["daily_3_streak"], 100, 9)).toEqual([
      "daily_3_streak",
      "first_publish",
    ]);
  });

  it("la racha que otorga la medalla se construye con fechas consecutivas", () => {
    let streak = { dailyStreak: 0, lastDailyDate: null as string | null };
    for (const date of ["2026-07-28", "2026-07-29", "2026-07-29"]) {
      streak = updateDailyStreak(streak, date);
    }
    expect(medalsAfterSubmission([], 0, streak.dailyStreak)).not.toContain(
      "daily_3_streak",
    );

    streak = updateDailyStreak(streak, "2026-07-30");
    expect(streak.dailyStreak).toBe(3);
    expect(medalsAfterSubmission([], 0, streak.dailyStreak)).toContain(
      "daily_3_streak",
    );
  });
});
