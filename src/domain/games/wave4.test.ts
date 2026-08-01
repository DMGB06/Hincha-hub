import { describe, expect, it } from "vitest";
import {
  isPlausibleReaction,
  MIN_REACTION_MS,
  scoreAtajaPenalAnswers,
  toPublicAtajaPenal,
  type AtajaPenalItem,
} from "@/domain/games/ataja-penal";
import {
  scoreDecadaLocaAnswers,
  toPublicDecadaLoca,
  type DecadaLocaItem,
} from "@/domain/games/decada-loca";
import {
  golazoPoints,
  scoreGolazoExactoAnswers,
  toPublicGolazoExacto,
  type GolazoExactoItem,
} from "@/domain/games/golazo-exacto";
import {
  scoreJuezLineaAnswers,
  toPublicJuezLinea,
  type JuezLineaItem,
} from "@/domain/games/juez-linea";
import {
  scoreVarMentalAnswers,
  toPublicVarMental,
  type VarMentalItem,
} from "@/domain/games/var-mental";

const decada: DecadaLocaItem = {
  id: "dl1",
  prompt: "¿En qué década ganó Argentina su primer Mundial?",
  choices: ["1930s", "1970s", "1980s", "2020s"],
  correctIndex: 1,
};

const varItem: VarMentalItem = {
  id: "vm1",
  prompt: "El atacante toca con la mano y mete el gol.",
  correct: "anulado",
};

const juez: JuezLineaItem = {
  id: "jl1",
  prompt: "¿Cómo fallás?",
  scene: {
    ball: { x: 40, y: 50 },
    attacker: { x: 70, y: 45 },
    defender: { x: 60, y: 50 },
    attackDir: "right",
  },
  choices: ["Offside", "Jugada válida", "Falta", "Penal"],
  correctIndex: 0,
};

const penal: AtajaPenalItem = {
  id: "ap1",
  correctZone: 2,
  windowMs: 1500,
};

const golazo: GolazoExactoItem = {
  id: "ge1",
  target: 50,
  sweetWidth: 16,
  cycleMs: 1600,
};

describe("decada_loca", () => {
  it("toPublic no filtra respuesta", () => {
    expect(toPublicDecadaLoca(decada)).not.toHaveProperty("correctIndex");
  });

  it("puntúa aciertos", () => {
    const ok = scoreDecadaLocaAnswers(
      [decada],
      [{ itemId: "dl1", choiceIndex: 1 }],
      500,
      45,
    );
    expect(ok.correct).toBe(1);
    expect(ok.score).toBeGreaterThanOrEqual(100);
  });
});

describe("var_mental", () => {
  it("toPublic solo manda el prompt", () => {
    const pub = toPublicVarMental(varItem);
    expect(pub).toEqual({ id: "vm1", prompt: varItem.prompt });
  });

  it("puntúa valido/anulado", () => {
    const ok = scoreVarMentalAnswers(
      [varItem],
      [{ itemId: "vm1", choice: "anulado" }],
      500,
      40,
    );
    expect(ok.correct).toBe(1);
    const bad = scoreVarMentalAnswers(
      [varItem],
      [{ itemId: "vm1", choice: "valido" }],
      500,
      40,
    );
    expect(bad.score).toBe(0);
  });
});

describe("juez_linea", () => {
  it("toPublic manda la escena sin respuesta", () => {
    const pub = toPublicJuezLinea(juez);
    expect(pub.scene.attacker).toEqual({ x: 70, y: 45 });
    expect(pub).not.toHaveProperty("correctIndex");
  });

  it("puntúa como MCQ", () => {
    const r = scoreJuezLineaAnswers(
      [juez],
      [{ itemId: "jl1", choiceIndex: 0 }],
      800,
      50,
    );
    expect(r.correct).toBe(1);
  });
});

describe("ataja_penal", () => {
  it("toPublic manda la zona para animar el tiro (score sigue en server)", () => {
    expect(toPublicAtajaPenal(penal)).toEqual({
      id: "ap1",
      windowMs: 1500,
      correctZone: 2,
    });
  });

  it("rechaza reacciones imposibles", () => {
    expect(isPlausibleReaction(100, 1500)).toBe(false);
    expect(isPlausibleReaction(MIN_REACTION_MS, 1500)).toBe(true);
    expect(isPlausibleReaction(9000, 1500)).toBe(false);
  });

  it("solo cuenta acierto con zona + reacción plausible", () => {
    const ok = scoreAtajaPenalAnswers(
      [penal],
      [{ itemId: "ap1", zone: 2, reactionMs: 400 }],
      1000,
      40,
    );
    expect(ok.correct).toBe(1);

    const tooFast = scoreAtajaPenalAnswers(
      [penal],
      [{ itemId: "ap1", zone: 2, reactionMs: 50 }],
      1000,
      40,
    );
    expect(tooFast.correct).toBe(0);

    const wrongZone = scoreAtajaPenalAnswers(
      [penal],
      [{ itemId: "ap1", zone: 0, reactionMs: 400 }],
      1000,
      40,
    );
    expect(wrongZone.correct).toBe(0);
  });
});

describe("golazo_exacto", () => {
  it("toPublic manda el punto dulce (es un juego de timing)", () => {
    expect(toPublicGolazoExacto(golazo)).toEqual({
      id: "ge1",
      target: 50,
      sweetWidth: 16,
      cycleMs: 1600,
    });
  });

  it("golazoPoints da 100 en el sweet spot y cae afuera", () => {
    expect(golazoPoints(golazo, 50)).toBe(100);
    expect(golazoPoints(golazo, 55)).toBe(100);
    expect(golazoPoints(golazo, 0)).toBe(0);
    expect(golazoPoints(golazo, 70)).toBeLessThan(100);
  });

  it("sin reacción plausible no suma puntos", () => {
    const cheat = scoreGolazoExactoAnswers(
      [golazo],
      [{ itemId: "ge1", value: 50, reactionMs: 10 }],
      500,
      40,
    );
    expect(cheat.score).toBe(0);

    const ok = scoreGolazoExactoAnswers(
      [golazo],
      [{ itemId: "ge1", value: 50, reactionMs: 400 }],
      500,
      40,
    );
    expect(ok.correct).toBe(1);
    expect(ok.score).toBeGreaterThanOrEqual(100);
  });
});
