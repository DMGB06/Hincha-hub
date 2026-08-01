"use client";

import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type MitoVerdadItem = { id: string; statement: string };

export function MitoVerdadQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as MitoVerdadItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">¿Mito o verdad?</p>
      <div className="rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-elev)] px-4 py-5">
        <h2 className="text-xl font-semibold leading-snug text-[var(--hh-text)]">
          {q.statement}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["mito", "Mito"],
            ["verdad", "Verdad"],
          ] as const
        ).map(([choice, label]) => (
          <button
            key={choice}
            type="button"
            className={
              picked === choice ? "hh-btn-primary py-4" : "hh-btn-secondary py-4"
            }
            disabled={submitting || locked}
            onClick={() => commit(choice, { itemId: q.id, choice })}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
