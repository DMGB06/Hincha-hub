import { describe, expect, it } from "vitest";
import { pointsForPlacement, rankRound } from "@/domain/mesa/scoring";

describe("mesa scoring", () => {
  it("puntos por puesto", () => {
    expect(pointsForPlacement(1)).toBe(5);
    expect(pointsForPlacement(2)).toBe(3);
    expect(pointsForPlacement(3)).toBe(2);
    expect(pointsForPlacement(4)).toBe(1);
    expect(pointsForPlacement(5)).toBe(1);
  });

  it("2 jugadores: 5 y 3", () => {
    const rows = rankRound([
      { memberId: "a", rawScore: 200, answeredMs: 1000, timedOut: false },
      { memberId: "b", rawScore: 100, answeredMs: 2000, timedOut: false },
    ]);
    expect(rows).toEqual([
      {
        memberId: "a",
        placement: 1,
        points: 5,
        rawScore: 200,
        answeredMs: 1000,
      },
      {
        memberId: "b",
        placement: 2,
        points: 3,
        rawScore: 100,
        answeredMs: 2000,
      },
    ]);
  });

  it("empates exactos comparten puesto y puntos", () => {
    const rows = rankRound([
      { memberId: "a", rawScore: 150, answeredMs: 900, timedOut: false },
      { memberId: "b", rawScore: 150, answeredMs: 900, timedOut: false },
      { memberId: "c", rawScore: 50, answeredMs: 1000, timedOut: false },
    ]);
    expect(rows.filter((r) => r.placement === 1)).toHaveLength(2);
    expect(rows.filter((r) => r.placement === 1).every((r) => r.points === 5)).toBe(
      true,
    );
    expect(rows.find((r) => r.memberId === "c")).toMatchObject({
      placement: 3,
      points: 2,
    });
  });

  it("timeout vale 0", () => {
    const rows = rankRound([
      { memberId: "a", rawScore: 10, answeredMs: null, timedOut: true },
      { memberId: "b", rawScore: 50, answeredMs: 800, timedOut: false },
    ]);
    expect(rows.find((r) => r.memberId === "a")?.points).toBe(0);
    expect(rows.find((r) => r.memberId === "b")?.points).toBe(5);
  });
});
