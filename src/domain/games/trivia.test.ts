import { describe, expect, it } from "vitest";
import {
  scoreTriviaAnswers,
  toPublicTrivia,
  type TriviaQuestion,
} from "@/domain/games/trivia";

const questions: TriviaQuestion[] = [
  {
    id: "t1",
    prompt: "Q1",
    choices: ["a", "b", "c", "d"],
    correctIndex: 1,
  },
  {
    id: "t2",
    prompt: "Q2",
    choices: ["a", "b", "c", "d"],
    correctIndex: 0,
  },
];

describe("toPublicTrivia", () => {
  it("oculta correctIndex", () => {
    const pub = toPublicTrivia(questions[0]);
    expect(pub).toEqual({
      id: "t1",
      prompt: "Q1",
      choices: ["a", "b", "c", "d"],
    });
    expect(pub).not.toHaveProperty("correctIndex");
  });
});

describe("scoreTriviaAnswers", () => {
  it("suma 100 por acierto y bonus por tiempo", () => {
    const result = scoreTriviaAnswers(
      questions,
      [
        { itemId: "t1", choiceIndex: 1 },
        { itemId: "t2", choiceIndex: 0 },
      ],
      0,
      45,
    );
    expect(result.correct).toBe(2);
    expect(result.total).toBe(2);
    expect(result.score).toBe(250);
  });

  it("sin aciertos no da bonus", () => {
    const result = scoreTriviaAnswers(
      questions,
      [
        { itemId: "t1", choiceIndex: 0 },
        { itemId: "t2", choiceIndex: 2 },
      ],
      1000,
      45,
    );
    expect(result).toEqual({ score: 0, correct: 0, total: 2 });
  });

  it("ignora itemId desconocido", () => {
    const result = scoreTriviaAnswers(
      questions,
      [{ itemId: "ghost", choiceIndex: 1 }],
      0,
      45,
    );
    expect(result.correct).toBe(0);
    expect(result.total).toBe(2);
  });
});
