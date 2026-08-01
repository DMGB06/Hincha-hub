"use client";

import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type Scene = {
  ball: { x: number; y: number };
  attacker: { x: number; y: number };
  defender: { x: number; y: number };
  attackDir: "right" | "left";
};

type JuezItem = {
  id: string;
  prompt: string;
  scene: Scene;
  choices: string[];
};

function PitchDiagram({ scene }: { scene: Scene }) {
  const W = 200;
  const H = 130;
  const px = (n: number) => (n / 100) * W;
  const py = (n: number) => (n / 100) * H;
  const lineX = px(scene.defender.x);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full" aria-hidden="true">
      <rect
        x={2}
        y={2}
        width={W - 4}
        height={H - 4}
        rx={8}
        fill="rgba(46,125,50,0.28)"
        stroke="rgba(255,255,255,0.25)"
      />
      {/* Área del lado del ataque */}
      {scene.attackDir === "right" ? (
        <rect
          x={W - 34}
          y={H / 2 - 28}
          width={30}
          height={56}
          fill="none"
          stroke="rgba(255,255,255,0.2)"
        />
      ) : (
        <rect
          x={4}
          y={H / 2 - 28}
          width={30}
          height={56}
          fill="none"
          stroke="rgba(255,255,255,0.2)"
        />
      )}
      {/* Línea de offside (defensor) */}
      <line
        x1={lineX}
        y1={6}
        x2={lineX}
        y2={H - 6}
        stroke="var(--hh-warm)"
        strokeWidth={1.5}
        strokeDasharray="4 3"
        opacity={0.85}
      />
      {/* Defensor */}
      <circle
        cx={px(scene.defender.x)}
        cy={py(scene.defender.y)}
        r={7}
        fill="var(--hh-muted)"
      />
      <text
        x={px(scene.defender.x)}
        y={py(scene.defender.y) + 3}
        textAnchor="middle"
        fontSize={8}
        fontWeight={800}
        fill="#111"
      >
        D
      </text>
      {/* Atacante */}
      <circle
        cx={px(scene.attacker.x)}
        cy={py(scene.attacker.y)}
        r={7}
        fill="var(--hh-warm)"
      />
      <text
        x={px(scene.attacker.x)}
        y={py(scene.attacker.y) + 3}
        textAnchor="middle"
        fontSize={8}
        fontWeight={800}
        fill="#111"
      >
        A
      </text>
      {/* Balón */}
      <circle
        cx={px(scene.ball.x)}
        cy={py(scene.ball.y)}
        r={4.5}
        fill="var(--hh-text)"
      />
      {/* Flecha de dirección del ataque */}
      {scene.attackDir === "right" ? (
        <path
          d={`M${W - 22} 14 l10 0 m-4 -3 l4 3 l-4 3`}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />
      ) : (
        <path
          d={`M22 14 l-10 0 m4 -3 l-4 3 l4 3`}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** Juez de Línea: diagrama + fallo MCQ. */
export function JuezLineaQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as JuezItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <h2 className="text-lg font-semibold leading-snug text-[var(--hh-text)]">
        {q.prompt}
      </h2>
      <div className="rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-elev)] p-2">
        <PitchDiagram scene={q.scene} />
        <p className="px-2 pb-1 text-center text-[10px] text-[var(--hh-muted)]">
          A = atacante · D = defensor · línea punteada = línea del defensor
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {q.choices.map((choice, i) => {
          const key = String(i);
          return (
            <button
              key={`${q.id}-${i}`}
              type="button"
              className={picked === key ? "hh-btn-primary" : "hh-btn-secondary"}
              disabled={submitting || locked}
              onClick={() =>
                commit(key, { itemId: q.id, choiceIndex: i })
              }
            >
              {choice}
            </button>
          );
        })}
      </div>
    </>
  );
}
