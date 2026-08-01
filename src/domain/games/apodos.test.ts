import { describe, expect, it } from "vitest";
import {
  scoreApodosAnswers,
  toPublicApodos,
  type ApodosItem,
} from "@/domain/games/apodos";

const items: ApodosItem[] = [
  {
    id: "ap1",
    prompt: "¿De quién es 'La Academia'?",
    choices: ["Racing", "Boca", "River", "Independiente"],
    correctIndex: 0,
  },
];

describe("apodos", () => {
  it("oculta correctIndex", () => {
    expect(toPublicApodos(items[0])).not.toHaveProperty("correctIndex");
  });

  it("puntúa el apodo correcto", () => {
    const result = scoreApodosAnswers(
      items,
      [{ itemId: "ap1", choiceIndex: 0 }],
      0,
      40,
    );
    expect(result.correct).toBe(1);
    expect(result.score).toBe(150);
  });
});
