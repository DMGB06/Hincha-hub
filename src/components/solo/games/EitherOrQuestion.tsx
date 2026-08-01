"use client";

import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type EitherItem = {
  id: string;
  prompt: string;
  optionA: string;
  optionB: string;
};

export function EitherOrQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as EitherItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <h2 className="text-xl font-semibold leading-snug text-[var(--hh-text)]">
        {q.prompt}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["A", q.optionA],
            ["B", q.optionB],
          ] as const
        ).map(([choice, label]) => (
          <button
            key={choice}
            type="button"
            className={
              picked === choice
                ? "hh-btn-primary min-h-28 text-lg font-bold"
                : "hh-btn-secondary min-h-28 text-lg font-bold"
            }
            disabled={submitting || locked}
            onClick={() =>
              commit(choice, { itemId: q.id, choice })
            }
          >
            <span className="mb-1 block text-xs opacity-70">{choice}</span>
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
