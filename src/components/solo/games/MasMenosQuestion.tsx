"use client";

import { useState } from "react";
import type { GameQuestionProps } from "./types";

type MasMenosItem = {
  id: string;
  prompt: string;
  min: number;
  max: number;
  unit?: string;
};

export function MasMenosQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as MasMenosItem;
  const midpoint = Math.round((q.min + q.max) / 2);
  const [value, setValue] = useState<number | null>(null);
  const current = value ?? midpoint;
  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">Afiná el número</p>
      <h2 className="text-xl font-semibold leading-snug text-[var(--hh-text)]">
        {q.prompt}
      </h2>
      <div className="rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-elev)] px-4 py-5 text-center">
        <p className="hh-font-mono text-4xl text-[var(--hh-warm)]">{current}</p>
        {q.unit ? (
          <p className="mt-1 text-xs text-[var(--hh-muted)]">{q.unit}</p>
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="hh-btn-secondary"
          style={{ paddingInline: "0.9rem" }}
          aria-label="Restar uno"
          onClick={() => setValue(Math.max(q.min, current - 1))}
        >
          −
        </button>
        <input
          type="range"
          className="hh-range w-full"
          min={q.min}
          max={q.max}
          step={1}
          value={current}
          onChange={(e) => setValue(Number(e.target.value))}
          aria-label="Tu número"
        />
        <button
          type="button"
          className="hh-btn-secondary"
          style={{ paddingInline: "0.9rem" }}
          aria-label="Sumar uno"
          onClick={() => setValue(Math.min(q.max, current + 1))}
        >
          +
        </button>
      </div>
      <div className="flex justify-between text-xs text-[var(--hh-muted)]">
        <span>{q.min}</span>
        <span>{q.max}</span>
      </div>
      <button
        type="button"
        className="hh-btn-primary w-full"
        disabled={submitting}
        onClick={() => onAnswer({ itemId: q.id, value: current })}
      >
        Confirmar
      </button>
    </>
  );
}
