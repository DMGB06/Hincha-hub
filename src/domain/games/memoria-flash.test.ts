import { describe, expect, it } from "vitest";
import {
  buildMemoriaPlayable,
  scoreMemoriaFlashAnswers,
  toPublicMemoriaFlash,
  type MemoriaFlashItem,
} from "@/domain/games/memoria-flash";

const item: MemoriaFlashItem = {
  id: "mf1",
  theme: "Campeones del mundo",
  shown: ["Brasil", "Alemania", "Italia", "Uruguay"],
  intruder: "Países Bajos",
};

describe("memoria-flash", () => {
  it("arma la grilla determinista con el intruso adentro", () => {
    const a = buildMemoriaPlayable(item, "seed-1");
    const b = buildMemoriaPlayable(item, "seed-1");
    expect(a.grid).toEqual(b.grid);
    expect(a.grid).toHaveLength(5);
    expect(a.grid[a.intruderIndex]).toBe("Países Bajos");
    expect(new Set(a.grid)).toEqual(
      new Set([...item.shown, item.intruder]),
    );
  });

  it("el público no expone intruderIndex", () => {
    const playable = buildMemoriaPlayable(item, "seed-1");
    const pub = toPublicMemoriaFlash(playable);
    expect(pub).not.toHaveProperty("intruderIndex");
    expect(pub.grid).toEqual(playable.grid);
  });

  it("puntúa tocar el intruso", () => {
    const playable = buildMemoriaPlayable(item, "seed-1");
    const ok = scoreMemoriaFlashAnswers(
      [playable],
      [{ itemId: "mf1", choiceIndex: playable.intruderIndex }],
      0,
      60,
    );
    expect(ok).toEqual({ score: 150, correct: 1, total: 1 });

    const bad = scoreMemoriaFlashAnswers(
      [playable],
      [{ itemId: "mf1", choiceIndex: (playable.intruderIndex + 1) % 5 }],
      0,
      60,
    );
    expect(bad.correct).toBe(0);
  });
});
