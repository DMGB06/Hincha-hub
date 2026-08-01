import { describe, expect, it } from "vitest";
import {
  scoreCadenaTacticaAnswers,
  toPublicCadenaTactica,
  type CadenaTacticaItem,
} from "@/domain/games/cadena-tactica";
import {
  scoreCamisetaCodigoAnswers,
  toPublicCamisetaCodigo,
  type CamisetaCodigoItem,
} from "@/domain/games/camiseta-codigo";
import {
  scoreCambioDtAnswers,
  toPublicCambioDt,
  type CambioDtItem,
} from "@/domain/games/cambio-dt";
import {
  isValidOrder,
  scoreRankeaRachaAnswers,
  shuffleRankeaItem,
  toPublicRankeaRacha,
  type RankeaRachaItem,
} from "@/domain/games/rankea-racha";

const cadena: CadenaTacticaItem = {
  id: "ct1",
  prompt: "Campeones del Mundial",
  links: ["España 2010", "Alemania 2014", "?", "Argentina 2022"],
  choices: ["Francia", "Brasil", "Italia", "Inglaterra"],
  correctIndex: 0,
};

const camiseta: CamisetaCodigoItem = {
  id: "cc1",
  pattern: "stripes",
  colors: ["#75AADB", "#FFFFFF"],
  choices: ["Argentina", "Uruguay", "Chile", "México"],
  correctIndex: 0,
};

const cambio: CambioDtItem = {
  id: "cd1",
  situation: "Vas 0-1 al 75'. Necesitás empatar.",
  formation: "5-4-1",
  lines: [5, 4, 1],
  choices: [
    "Pasar a 4-3-3 y meter otro delantero",
    "Meter un tercer central",
    "Bajar a línea de 6",
    "Sacar al único 9 y jugar sin punta",
  ],
  correctIndex: 0,
};

const rankea: RankeaRachaItem = {
  id: "rr1",
  prompt: "Del más antiguo al más reciente",
  entries: [
    { label: "Qatar 2022", value: 2022 },
    { label: "Italia 90", value: 1990 },
    { label: "Francia 98", value: 1998 },
    { label: "Sudáfrica 2010", value: 2010 },
  ],
};

describe("cadena_tactica", () => {
  it("toPublic no filtra la respuesta", () => {
    const pub = toPublicCadenaTactica(cadena);
    expect(pub).not.toHaveProperty("correctIndex");
    expect(pub.links).toContain("?");
  });

  it("puntúa aciertos con bonus", () => {
    const r = scoreCadenaTacticaAnswers(
      [cadena],
      [{ itemId: "ct1", choiceIndex: 0 }],
      1000,
      45,
    );
    expect(r.correct).toBe(1);
    expect(r.score).toBeGreaterThanOrEqual(100);
    const wrong = scoreCadenaTacticaAnswers(
      [cadena],
      [{ itemId: "ct1", choiceIndex: 2 }],
      1000,
      45,
    );
    expect(wrong).toMatchObject({ score: 0, correct: 0, total: 1 });
  });
});

describe("camiseta_codigo", () => {
  it("toPublic conserva patrón y colores, sin respuesta", () => {
    const pub = toPublicCamisetaCodigo(camiseta);
    expect(pub).not.toHaveProperty("correctIndex");
    expect(pub.pattern).toBe("stripes");
    expect(pub.colors).toEqual(["#75AADB", "#FFFFFF"]);
  });

  it("puntúa como MCQ", () => {
    const r = scoreCamisetaCodigoAnswers(
      [camiseta],
      [{ itemId: "cc1", choiceIndex: 0 }],
      500,
      45,
    );
    expect(r.correct).toBe(1);
  });
});

describe("cambio_dt", () => {
  it("toPublic manda situación y pizarra, sin respuesta", () => {
    const pub = toPublicCambioDt(cambio);
    expect(pub).not.toHaveProperty("correctIndex");
    expect(pub).not.toHaveProperty("explainNote");
    expect(pub.situation).toContain("0-1");
    expect(pub.formation).toBe("5-4-1");
    expect(pub.lines).toEqual([5, 4, 1]);
  });

  it("puntúa como MCQ", () => {
    const ok = scoreCambioDtAnswers(
      [cambio],
      [{ itemId: "cd1", choiceIndex: 0 }],
      500,
      50,
    );
    expect(ok.correct).toBe(1);
    const bad = scoreCambioDtAnswers(
      [cambio],
      [{ itemId: "cd1", choiceIndex: 2 }],
      500,
      50,
    );
    expect(bad).toMatchObject({ score: 0, correct: 0, total: 1 });
  });
});

describe("rankea_racha", () => {
  it("shuffleRankeaItem es determinista y conserva las 4 entradas", () => {
    const a = shuffleRankeaItem(rankea, "seed-1");
    const b = shuffleRankeaItem(rankea, "seed-1");
    expect(a.entries).toEqual(b.entries);
    expect([...a.entries].sort((x, y) => x.value - y.value)).toEqual(
      [...rankea.entries].sort((x, y) => x.value - y.value),
    );
  });

  it("toPublic manda solo etiquetas", () => {
    const pub = toPublicRankeaRacha(rankea);
    expect(pub.entries).toEqual([
      "Qatar 2022",
      "Italia 90",
      "Francia 98",
      "Sudáfrica 2010",
    ]);
    expect(JSON.stringify(pub)).not.toContain("1990");
  });

  it("isValidOrder exige permutación exacta", () => {
    expect(isValidOrder([2, 0, 3, 1], 4)).toBe(true);
    expect(isValidOrder([0, 1, 2], 4)).toBe(false);
    expect(isValidOrder([0, 0, 2, 3], 4)).toBe(false);
    expect(isValidOrder([0, 1, 2, 4], 4)).toBe(false);
    expect(isValidOrder("0123", 4)).toBe(false);
  });

  it("acierta solo con el orden ascendente correcto", () => {
    // entries: [2022, 1990, 1998, 2010] → ascendente = índices [1, 2, 3, 0]
    const ok = scoreRankeaRachaAnswers(
      [rankea],
      [{ itemId: "rr1", order: [1, 2, 3, 0] }],
      2000,
      75,
    );
    expect(ok.correct).toBe(1);
    expect(ok.score).toBeGreaterThanOrEqual(100);

    const bad = scoreRankeaRachaAnswers(
      [rankea],
      [{ itemId: "rr1", order: [0, 1, 2, 3] }],
      2000,
      75,
    );
    expect(bad).toMatchObject({ score: 0, correct: 0, total: 1 });

    const invalid = scoreRankeaRachaAnswers(
      [rankea],
      [{ itemId: "rr1", order: [0, 0, 1, 2] }],
      2000,
      75,
    );
    expect(invalid.correct).toBe(0);
  });
});
