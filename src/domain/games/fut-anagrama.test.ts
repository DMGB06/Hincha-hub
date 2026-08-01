import { describe, expect, it } from "vitest";
import {
  isFutAnagramaCorrect,
  scrambleLetters,
  scoreFutAnagramaAnswers,
  toPublicFutAnagrama,
  type FutAnagramaItem,
} from "@/domain/games/fut-anagrama";

const item: FutAnagramaItem = {
  id: "fa1",
  answer: "Messi",
  acceptedAliases: ["leo messi"],
  hint: "10 argentino",
};

describe("fut-anagrama", () => {
  it("mezcla letras de forma determinista", () => {
    const a = scrambleLetters("Messi", "seed:fa1");
    const b = scrambleLetters("Messi", "seed:fa1");
    expect(a).toBe(b);
    expect(a.replace(/\s/g, "").length).toBe(5);
    expect(a.replace(/\s/g, "")).not.toBe("MESSI");
  });

  it("oculta la respuesta y expone letras mezcladas", () => {
    const pub = toPublicFutAnagrama(item, "seed");
    expect(pub.letterCount).toBe(5);
    expect(pub.hint).toBe("10 argentino");
    expect(pub).not.toHaveProperty("answer");
  });

  it("acepta aliases normalizados", () => {
    expect(isFutAnagramaCorrect(item, "MESSI")).toBe(true);
    expect(isFutAnagramaCorrect(item, "Leo Messi")).toBe(true);
    expect(isFutAnagramaCorrect(item, "Ronaldo")).toBe(false);
  });

  it("puntúa respuestas de texto", () => {
    const result = scoreFutAnagramaAnswers(
      [item],
      [{ itemId: "fa1", answerText: "messi" }],
      0,
      50,
    );
    expect(result).toEqual({ score: 150, correct: 1, total: 1 });
  });
});
