"use client";

import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type DobleCondicionItem = {
  id: string;
  conditionA: string;
  conditionB: string;
  choices: string[];
};

export function DobleCondicionQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as DobleCondicionItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">Cumple las dos</p>
      <div className="flex flex-wrap gap-2">
        <span className="rounded-full border border-[var(--hh-line)] bg-[var(--hh-elev)] px-3 py-1 text-sm text-[var(--hh-text)]">
          {q.conditionA}
        </span>
        <span className="text-[var(--hh-muted)]">+</span>
        <span className="rounded-full border border-[var(--hh-line)] bg-[var(--hh-elev)] px-3 py-1 text-sm text-[var(--hh-text)]">
          {q.conditionB}
        </span>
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