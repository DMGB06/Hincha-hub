"use client";

import { useState } from "react";
import type { GameQuestionProps } from "./types";
import { useCommitAnswer } from "./useCommitAnswer";

type QuienSoyItem = { id: string; clues: string[]; choices: string[] };

export function QuienSoyQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as QuienSoyItem;
  const [cluesShown, setCluesShown] = useState(1);
  const { picked, commit, locked } = useCommitAnswer(onAnswer);
  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">
        ¿Quién soy? · pista {cluesShown}/3
      </p>
      <ul className="space-y-2">
        {q.clues.slice(0, cluesShown).map((clue, i) => (
          <li
            key={`${q.id}-clue-${i}`}
            className="rounded-xl bg-[var(--hh-surface)] px-4 py-3 text-[var(--hh-text)]"
          >
            {clue}
          </li>
        ))}
      </ul>
      {cluesShown < 3 ? (
        <button
          type="button"
          className="hh-btn-secondary w-full"
          disabled={submitting}
          onClick={() => setCluesShown((c) => Math.min(3, c + 1))}
        >
          Otra pista (menos puntos)
        </button>
      ) : null}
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
                commit(key, {
                  itemId: q.id,
                  choiceIndex: i,
                  cluesUsed: cluesShown,
                })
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
