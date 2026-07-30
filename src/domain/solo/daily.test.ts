import { describe, expect, it } from "vitest";
import {
  challengeDateInBogota,
  dailySeedHash,
  dailyTimezone,
  pickDailyGame,
  pickIndices,
} from "@/domain/solo/daily";

describe("daily helpers", () => {
  it("usa timezone America/Bogota", () => {
    expect(dailyTimezone()).toBe("America/Bogota");
  });

  it("devuelve fecha YYYY-MM-DD", () => {
    expect(challengeDateInBogota(new Date("2026-07-29T18:00:00Z"))).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
  });

  it("seedHash es determinista", () => {
    expect(dailySeedHash("2026-07-29", "trivia_speed")).toBe(
      dailySeedHash("2026-07-29", "trivia_speed"),
    );
    expect(dailySeedHash("2026-07-29", "trivia_speed")).not.toBe(
      dailySeedHash("2026-07-30", "trivia_speed"),
    );
  });

  it("pickDailyGame es determinista por fecha", () => {
    expect(pickDailyGame("2026-07-29")).toBe(pickDailyGame("2026-07-29"));
    expect(["trivia_speed", "either_or"]).toContain(pickDailyGame("2026-07-29"));
  });

  it("pickIndices no repite y respeta count", () => {
    const idxs = pickIndices("seed-a", 10, 8);
    expect(idxs).toHaveLength(8);
    expect(new Set(idxs).size).toBe(8);
    expect(idxs.every((i) => i >= 0 && i < 10)).toBe(true);
  });

  it("misma seed produce mismos índices", () => {
    expect(pickIndices("daily:x", 12, 8)).toEqual(pickIndices("daily:x", 12, 8));
  });
});
