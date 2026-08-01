import { describe, expect, it } from "vitest";
import {
  scoreMitoVerdadAnswers,
  toPublicMitoVerdad,
  type MitoVerdadItem,
} from "@/domain/games/mito-verdad";

const items: MitoVerdadItem[] = [
  { id: "mv1", statement: "S1", correct: "verdad" },
  { id: "mv2", statement: "S2", correct: "mito" },
];

describe("mito-verdad", () => {
  it("oculta la respuesta correcta", () => {
    const pub = toPublicMitoVerdad(items[0]);
    expect(pub).toEqual({ id: "mv1", statement: "S1" });
    expect(pub).not.toHaveProperty("correct");
  });

  it("puntúa aciertos con bonus de tiempo", () => {
    const result = scoreMitoVerdadAnswers(
      items,
      [
        { itemId: "mv1", choice: "verdad" },
        { itemId: "mv2", choice: "mito" },
      ],
      0,
      40,
    );
    expect(result).toEqual({ score: 250, correct: 2, total: 2 });
  });
});
