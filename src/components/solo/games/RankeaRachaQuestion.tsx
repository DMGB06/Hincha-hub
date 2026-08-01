"use client";

import { useState } from "react";
import type { GameQuestionProps } from "./types";

type RankeaItem = {
  id: string;
  prompt: string;
  entries: string[];
};

/**
 * Rankeá la Racha: ordenar 4 ítems tocando dos tarjetas para intercambiarlas
 * (sin drag). `order[k]` = índice de la entrada mostrada en la posición k.
 */
export function RankeaRachaQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as RankeaItem;
  const [order, setOrder] = useState<number[]>(() =>
    q.entries.map((_, i) => i),
  );
  const [selected, setSelected] = useState<number | null>(null);

  function tap(pos: number) {
    if (selected === null) {
      setSelected(pos);
      return;
    }
    if (selected === pos) {
      setSelected(null);
      return;
    }
    setOrder((prev) => {
      const next = [...prev];
      [next[selected], next[pos]] = [next[pos], next[selected]];
      return next;
    });
    setSelected(null);
  }

  return (
    <>
      <h2 className="text-lg font-semibold leading-snug text-[var(--hh-text)]">
        {q.prompt}
      </h2>
      <p className="text-xs text-[var(--hh-muted)]">
        Tocá dos tarjetas para intercambiarlas. Arriba va el menor / más
        antiguo.
      </p>
      <ol className="flex flex-col gap-2">
        {order.map((entryIndex, pos) => (
          <li key={q.entries[entryIndex]}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => tap(pos)}
              aria-pressed={selected === pos}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                selected === pos
                  ? "border-[var(--hh-warm)] bg-[var(--hh-warm)] text-[#111]"
                  : "border-[var(--hh-line)] bg-[var(--hh-surface)] text-[var(--hh-text)]"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  selected === pos
                    ? "bg-[#111] text-[var(--hh-warm)]"
                    : "bg-[rgba(255,255,255,0.08)] text-[var(--hh-muted)]"
                }`}
              >
                {pos + 1}º
              </span>
              {q.entries[entryIndex]}
            </button>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="hh-btn-primary"
        disabled={submitting}
        onClick={() => onAnswer({ itemId: q.id, order })}
      >
        Confirmar orden
      </button>
    </>
  );
}
