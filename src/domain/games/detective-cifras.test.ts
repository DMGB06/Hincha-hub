import { describe, expect, it } from "vitest";
import {
  scoreDetectiveCifrasAnswers,
  toPublicDetectiveCifras,
  type DetectiveCifrasItem,
} from "@/domain/games/detective-cifras";

const items: DetectiveCifrasItem[] = [
  {
    id: "dc1",
    prompt: "¿Cuál es falsa?",
    choices: ["a", "b", "c", "d"],
    correctIndex: 2,
  },
];

describe("detective-cifras", () => {
  it("oculta correctIndex", () => {
    const pub = toPublicDetectiveCifras(items[0]);
    expect(pub.choices).toHaveLength(4);
    expect(pub).not.toHaveProperty("correctIndex");
  });

  it("puntúa la cifra falsa", () => {
    const result = scoreDetectiveCifrasAnswers(
      items,
      [{ itemId: "dc1", choiceIndex: 2 }],
      0,
      45,
    );
    expect(result.correct).toBe(1);
    expect(result.score).toBe(150);
  });
});
