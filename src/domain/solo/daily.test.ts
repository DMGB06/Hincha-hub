import { describe, expect, it } from "vitest";
import {
  challengeDateInBogota,
  dailySeedHash,
  dailyTimezone,
  GAME_ROTATION,
  pickDailyGame,
  pickIndices,
} from "@/domain/solo/daily";

/** Fecha YYYY-MM-DD sumando `days` a la época del ciclo (2026-01-01). */
function dateAt(days: number): string {
  const ms = Date.UTC(2026, 0, 1) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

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
    ]).toContain(pickDailyGame("2026-07-29"));
  });

  it("cada ciclo de N días trae los N juegos exactamente una vez", () => {
    const n = GAME_ROTATION.length;
    // Varios ciclos alineados a la época, incluyendo uno anterior a ella.
    for (const startDay of [-n, 0, n, n * 5]) {
      const window = Array.from({ length: n }, (_, i) =>
        pickDailyGame(dateAt(startDay + i)),
      );
      expect(new Set(window).size).toBe(n);
      expect([...window].sort()).toEqual([...GAME_ROTATION].sort());
    }
  });

  it("ciclos consecutivos tienen orden distinto", () => {
    const n = GAME_ROTATION.length;
    const cycleA = Array.from({ length: n }, (_, i) => pickDailyGame(dateAt(i)));
    const cycleB = Array.from({ length: n }, (_, i) =>
      pickDailyGame(dateAt(n + i)),
    );
    expect(cycleA).not.toEqual(cycleB);
  });

  it("nunca repite el mismo juego dos días seguidos", () => {
    // Cubre varios bordes de ciclo (incluye días previos a la época).
    for (let day = -30; day < 400; day++) {
      expect(pickDailyGame(dateAt(day))).not.toBe(pickDailyGame(dateAt(day + 1)));
    }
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
