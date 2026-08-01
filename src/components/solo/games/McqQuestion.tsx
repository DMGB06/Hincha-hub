"use client";

import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type McqItem = { id: string; prompt: string; choices: string[] };

/** Pregunta de opción múltiple con feedback visual al elegir. */
export function McqQuestion({ item, submitting, onAnswer }: GameQuestionProps) {
  const q = item as McqItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);

  return (
    <>
      <h2 className="text-xl font-semibold leading-snug text-[var(--hh-text)]">
        {q.prompt}
      </h2>
      <div className="flex flex-col gap-3">
        {q.choices.map((choice, i) => {
          const key = String(i);
          const selected = picked === key;
          return (
            <button
              key={`${q.id}-${i}`}
              type="button"
              className={
                selected
                  ? "hh-btn-primary"
                  : "hh-btn-secondary"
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
