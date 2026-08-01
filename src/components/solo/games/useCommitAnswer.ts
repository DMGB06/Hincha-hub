"use client";

import { useRef, useState } from "react";
import type { AnswerInput } from "./types";

const COMMIT_MS = 480;

/**
 * Evita la sensación de "machacar botones": marca la opción elegida,
 * espera un beat visual y recién ahí avanza a la siguiente.
 */
export function useCommitAnswer(
  onAnswer: (answer: AnswerInput) => void,
  delayMs = COMMIT_MS,
) {
  const [picked, setPicked] = useState<string | null>(null);
  const busy = useRef(false);

  function commit(key: string, answer: AnswerInput) {
    if (busy.current) return;
    busy.current = true;
    setPicked(key);
    window.setTimeout(() => {
      onAnswer(answer);
    }, delayMs);
  }

  return { picked, commit, locked: picked !== null };
}
