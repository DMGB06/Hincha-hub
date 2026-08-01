"use client";

import { useEffect, useState } from "react";
import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type MemoriaFlashItem = {
  id: string;
  theme: string;
  shown: string[];
  grid: string[];
};

/** Tiempo de memorización por ronda. */
const MEMORIZE_MS = 3500;

export function MemoriaFlashQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as MemoriaFlashItem;
  const [phase, setPhase] = useState<"memorize" | "recall">("memorize");
  const { picked, commit, locked } = useCommitAnswer(onAnswer);

  // Un solo timeout por ítem; la barra corre por CSS (sin re-renders).
  useEffect(() => {
    const t = setTimeout(() => setPhase("recall"), MEMORIZE_MS);
    return () => clearTimeout(t);
  }, []);

  if (phase === "memorize") {
    return (
      <>
        <p className="hh-chip-warm mb-1 w-fit text-xs">
          Memorizá · {q.theme}
        </p>
        <ul className="space-y-2">
          {q.shown.map((n) => (
            <li
              key={n}
              className="rounded-xl bg-[var(--hh-surface)] px-4 py-3 text-center text-lg font-semibold text-[var(--hh-text)]"
            >
              {n}
            </li>
          ))}
        </ul>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--hh-line)]">
          <div className="hh-anim-shrink h-full rounded-full bg-[var(--hh-warm)]" />
        </div>
      </>
    );
  }

  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">{q.theme}</p>
      <h2 className="text-xl font-semibold leading-snug text-[var(--hh-text)]">
        ¿Cuál NO estaba en la lista?
      </h2>
      <div className="flex flex-col gap-3">
        {q.grid.map((option, i) => {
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
              {option}
            </button>
          );
        })}
      </div>
    </>
  );
}
