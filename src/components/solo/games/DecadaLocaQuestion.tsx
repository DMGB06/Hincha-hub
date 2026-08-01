"use client";

import { McqQuestion } from "./McqQuestion";
import type { GameQuestionProps } from "./types";

/** Década Loca: MCQ de décadas (reusa el componente genérico). */
export function DecadaLocaQuestion(props: GameQuestionProps) {
  return <McqQuestion {...props} />;
}
