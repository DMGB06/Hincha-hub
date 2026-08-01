"use client";

import { useState } from "react";
import type { GameQuestionProps } from "./types";

type FutAnagramaItem = {
  id: string;
  scrambled: string;
  letterCount: number;
  hint?: string;
};

export function FutAnagramaQuestion({
  item,
  submitting,
  onAnswer,
}: GameQuestionProps) {
  const q = item as FutAnagramaItem;
  const [draft, setDraft] = useState("");
  return (
    <>
      <p className="hh-chip-warm mb-1 w-fit text-xs">Reordená las letras</p>
      <div className="rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-elev)] px-4 py-5 text-center">
        <p className="hh-font-mono text-2xl tracking-[0.35em] text-[var(--hh-warm)]">
          {q.scrambled}
        </p>
        <p className="mt-2 text-xs text-[var(--hh-muted)]">
          {q.letterCount} letras
          {q.hint ? ` · pista: ${q.hint}` : ""}
        </p>
      </div>
      <input
        className="w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Escribí el nombre"
        autoCapitalize="words"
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
