import { describe, expect, it } from "vitest";
import {
  scoreDobleCondicionAnswers,
  toPublicDobleCondicion,
  type DobleCondicionItem,
} from "@/domain/games/doble-condicion";

const items: DobleCondicionItem[] = [
  {
    id: "db1",
    conditionA: "Campeón del Mundo",
    conditionB: "CONMEBOL",
    choices: ["Argentina", "España", "EE.UU.", "Japón"],
    correctIndex: 0,
    explain: "Argentina es CONMEBOL y campeona del mundo.",
  },
];

describe("doble-condicion", () => {
  it("oculta correctIndex y explain", () => {
    const pub = toPublicDobleCondicion(items[0]);
    expect(pub.conditionA).toBe("Campeón del Mundo");
    expect(pub.conditionB).toBe("CONMEBOL");
    expect(pub).not.toHaveProperty("correctIndex");
    expect(pub).not.toHaveProperty("explain");
  });

  it("puntúa la intersección correcta", () => {
    const result = scoreDobleCondicionAnswers(
      items,
      [{ itemId: "db1", choiceIndex: 0 }],
      0,
      45,
    );
    expect(result.correct).toBe(1);
    expect(result.score).toBe(150);
  });
});
