"use client";

import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type CambioItem = {
  id: string;
  situation: string;
  formation: string;
  lines: number[];
  choices: string[];
};

function PitchSvg({ lines }: { lines: number[] }) {
  const W = 160;
  const H = 150;
  const rows = lines.map((count, i) => ({
    count,
    y: 118 - ((i + 1) * 90) / lines.length,
  }));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-36" aria-hidden="true">
      <rect
        x={4}
        y={4}
        width={W - 8}
        height={H - 8}
        rx={10}
        fill="rgba(46,125,50,0.25)"
        stroke="rgba(255,255,255,0.25)"
      />
      <rect
        x={W / 2 - 28}
        y={H - 30}
        width={56}
        height={22}
        fill="none"
        stroke="rgba(255,255,255,0.25)"
      />
      <circle cx={W / 2} cy={H - 18} r={6} fill="var(--hh-muted)" />
      {rows.map((row, ri) => {
        const gap = (W - 24) / (row.count + 1);
        return Array.from({ length: row.count }, (_, ci) => (
          <circle
            key={`${ri}-${ci}`}
            cx={12 + gap * (ci + 1)}
            cy={row.y}
            r={7}
            fill="var(--hh-warm)"
          />
        ));
      })}
    </svg>
  );
}

/** Cambio de DT: situación de partido + esquema actual → elegí el ajuste. */
export function CambioDtQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as CambioItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">Pensá como DT</p>
      <h2 className="text-lg font-semibold leading-snug text-[var(--hh-text)]">
        {q.situation}
      </h2>
      <div className="flex items-center gap-4 rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-elev)] p-3">
        <PitchSvg lines={q.lines} />
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-[var(--hh-muted)]">
            Esquema actual
          </p>
          <p className="hh-font-display text-2xl tracking-wide text-[var(--hh-warm)]">
            {q.formation}
          </p>
          <p className="text-xs text-[var(--hh-muted)]">
            ¿Qué cambio hacés?
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        {q.choices.map((choice, i) => {
          const key = String(i);
          return (
            <button
              key={`${q.id}-${i}`}
              type="button"
              className={
                picked === key
                  ? "hh-btn-primary text-left"
                  : "hh-btn-secondary text-left"
              }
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
