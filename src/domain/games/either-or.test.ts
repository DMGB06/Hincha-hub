import { describe, expect, it } from "vitest";
import {
  scoreEitherOrAnswers,
  toPublicEitherOr,
  type EitherOrItem,
} from "@/domain/games/either-or";

const items: EitherOrItem[] = [
  {
    id: "e1",
    prompt: "P1",
    optionA: "A1",
    optionB: "B1",
    correct: "A",
    factNote: "nota",
  },
  {
    id: "e2",
    prompt: "P2",
    optionA: "A2",
    optionB: "B2",
    correct: "B",
  },
];

describe("toPublicEitherOr", () => {
  it("oculta correct y factNote", () => {
    const pub = toPublicEitherOr(items[0]);
    expect(pub).toEqual({
      id: "e1",
      prompt: "P1",
      optionA: "A1",
      optionB: "B1",
    });
    expect(pub).not.toHaveProperty("correct");
    expect(pub).not.toHaveProperty("factNote");
  });
});

describe("scoreEitherOrAnswers", () => {
  it("puntúa aciertos con bonus de tiempo", () => {
    const result = scoreEitherOrAnswers(
      items,
      [
        { itemId: "e1", choice: "A" },
        { itemId: "e2", choice: "B" },
      ],
      0,
      40,
    );
    expect(result.correct).toBe(2);
    expect(result.total).toBe(2);
    expect(result.score).toBe(250);
  });

  it("cuenta solo los correctos", () => {
    const result = scoreEitherOrAnswers(
      items,
      [
        { itemId: "e1", choice: "B" },
        { itemId: "e2", choice: "B" },
      ],
      20_000,
      40,
    );
    expect(result.correct).toBe(1);
    expect(result.total).toBe(2);
    expect(result.score).toBeGreaterThanOrEqual(100);
    expect(result.score).toBeLessThan(200);
  });
});
