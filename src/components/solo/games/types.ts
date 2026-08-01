/** Respuesta que un componente de juego entrega a SoloPlay. */
export type AnswerInput = {
  itemId: string;
  choiceIndex?: number;
  choice?: "A" | "B" | "mito" | "verdad" | "valido" | "anulado";
  answerText?: string;
  value?: number;
  cluesUsed?: number;
  /** Rankeá la Racha: permutación de índices en el orden propuesto. */
  order?: number[];
  /** Atajá el Penal: zona tocada (0–5). */
  zone?: number;
  /** Skill games: tiempo de reacción reportado por el cliente. */
  reactionMs?: number;
};

/**
 * Props comunes de todos los componentes de pregunta. `item` llega sin tipar
 * porque el server garantiza el shape según el slug; cada componente castea
 * a su tipo propio.
 */
export type GameQuestionProps = {
  item: unknown;
  submitting: boolean;
  onAnswer: (answer: AnswerInput) => void;
};
