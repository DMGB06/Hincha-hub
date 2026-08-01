"use client";

import { useState } from "react";
import type { GameQuestionProps } from "./types";

type ClubDnaItem = {
  id: string;
  names: string[];
  puzzleType: "who_out" | "what_links";
};

export function ClubDnaQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as ClubDnaItem;
  const [draft, setDraft] = useState("");
  return (
    <>
      <h2 className="text-xl font-semibold text-[var(--hh-text)]">
        {q.puzzleType === "who_out" ? "¿Quién sobra?" : "¿Qué los une?"}
      </h2>
      <ul className="space-y-2">
        {q.names.map((n) => (
          <li key={n} className="rounded-xl bg-[var(--hh-surface)] px-4 py-3">
            {n}
          </li>
        ))}
      </ul>
      <input
        className="w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Escribí tu respuesta"
      />
      <button
        type="button"
        className="hh-btn-primary w-full"
        disabled={submitting || !draft.trim()}
        onClick={() => onAnswer({ itemId: q.id, answerText: draft })}
      >
        Enviar
      </button>
    </>
  );
}
