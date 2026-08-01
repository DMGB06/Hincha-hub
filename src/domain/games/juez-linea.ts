import { scoreWithTimeBonus } from "@/domain/games/score";

/** Escena mínima para dibujar el diagrama (coordenadas 0–100). */
export type JuezLineaScene = {
  /** Posición del balón. */
  ball: { x: number; y: number };
  /** Atacante en disputa. */
  attacker: { x: number; y: number };
  /** Defensor más atrasado (define la línea). */
  defender: { x: number; y: number };
  /** Dirección del ataque: hacia la derecha o izquierda. */
  attackDir: "right" | "left";
};

export type JuezLineaItem = {
  id: string;
  prompt: string;
  scene: JuezLineaScene;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  difficulty?: "facil" | "medio" | "dificil";
};

export type PublicJuezLineaItem = {
  id: string;
  prompt: string;
  scene: JuezLineaScene;
  choices: string[];
};

export function toPublicJuezLinea(item: JuezLineaItem): PublicJuezLineaItem {
  return {
    id: item.id,
    prompt: item.prompt,
    scene: {
      ball: { ...item.scene.ball },
      attacker: { ...item.scene.attacker },
      defender: { ...item.scene.defender },
      attackDir: item.scene.attackDir,
    },
    choices: [...item.choices],
  };
}

export function scoreJuezLineaAnswers(
  items: JuezLineaItem[],
  answers: Array<{ itemId: string; choiceIndex: number }>,
  durationMs: number,
  targetDurationSec: number,
): { score: number; correct: number; total: number } {
  const byId = new Map(items.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.itemId);
    if (q && a.choiceIndex === q.correctIndex) correct++;
  }
  return scoreWithTimeBonus(correct, items.length, durationMs, targetDurationSec);
}
