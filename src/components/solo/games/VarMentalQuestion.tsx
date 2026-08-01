"use client";

import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type VarItem = { id: string; prompt: string };

/** VAR Mental: ¿gol válido o anulado? */
export function VarMentalQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as VarItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">Revisá la jugada</p>
      <div className="rounded-2xl border border-dashed border-[var(--hh-warm)] bg-[var(--hh-elev)] px-4 py-5">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--hh-warm)]">
          VAR · chequeo
        </p>
        <h2 className="text-lg font-semibold leading-snug text-[var(--hh-text)]">
          {q.prompt}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["valido", "Válido"],
            ["anulado", "Anulado"],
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
