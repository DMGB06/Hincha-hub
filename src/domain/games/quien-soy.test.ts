import { describe, expect, it } from "vitest";
import {
  quienSoyPoints,
  scoreQuienSoyAnswers,
  toPublicQuienSoy,
  type QuienSoyItem,
} from "@/domain/games/quien-soy";

const item: QuienSoyItem = {
  id: "qs1",
  clues: ["Pista difícil", "Pista media", "Pista fácil"],
  choices: ["Messi", "Di María", "Mascherano", "Agüero"],
  correctIndex: 0,
};

describe("quien-soy", () => {
  it("oculta correctIndex y manda las 3 pistas", () => {
    const pub = toPublicQuienSoy(item);
    expect(pub.clues).toHaveLength(3);
    expect(pub).not.toHaveProperty("correctIndex");
  });

  it("menos pistas = más puntos", () => {
    expect(quienSoyPoints(1)).toBe(100);
    expect(quienSoyPoints(2)).toBe(80);
    expect(quienSoyPoints(3)).toBe(60);
  });

  it("puntúa acierto con pistas usadas", () => {
    const conUna = scoreQuienSoyAnswers(
      [item],
      [{ itemId: "qs1", choiceIndex: 0, cluesUsed: 1 }],
      0,
      60,
    );
    expect(conUna.correct).toBe(1);
    expect(conUna.score).toBe(150);

    const conTres = scoreQuienSoyAnswers(
      [item],
      [{ itemId: "qs1", choiceIndex: 0, cluesUsed: 3 }],
      0,
      60,
    );
    expect(conTres.score).toBe(110);

    const errado = scoreQuienSoyAnswers(
      [item],
      [{ itemId: "qs1", choiceIndex: 1, cluesUsed: 1 }],
      0,
      60,
    );
    expect(errado).toEqual({ score: 0, correct: 0, total: 1 });
  });
});
