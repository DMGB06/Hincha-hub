"use client";

import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type CadenaItem = {
  id: string;
  prompt: string;
  links: string[];
  choices: string[];
};

/** Cadena Táctica: completar el eslabón que falta (MCQ con render de cadena). */
export function CadenaTacticaQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as CadenaItem;
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <h2 className="text-lg font-semibold leading-snug text-[var(--hh-text)]">
        {q.prompt}
      </h2>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {q.links.map((link, i) => (
          <div key={`${q.id}-link-${i}`} className="flex items-center gap-2">
            {i > 0 ? (
              <span aria-hidden className="text-[var(--hh-muted)]">
                →
              </span>
            ) : null}
            <span
              className={
                link === "?"
                  ? "rounded-lg border-2 border-dashed border-[var(--hh-warm)] px-3 py-1.5 text-base font-extrabold text-[var(--hh-warm)]"
                  : "rounded-lg border border-[var(--hh-line)] bg-[var(--hh-surface)] px-3 py-1.5 text-sm font-semibold text-[var(--hh-text)]"
              }
            >
              {link}
            </span>
          </div>
        ))}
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
