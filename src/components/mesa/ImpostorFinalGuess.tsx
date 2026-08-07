"use client";

import { useState } from "react";

type Props = {
  endsAt: number | null;
  now: number;
  isImpostor: boolean;
  onGuess: (guess: string) => void;
};

export function ImpostorFinalGuess({
  endsAt,
  now,
  isImpostor,
  onGuess,
}: Props) {
  const [submitted, setSubmitted] = useState(false);
  const secs = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  return (
    <div className="space-y-4">
      <h2 className="hh-font-display text-2xl">Intento final</h2>
      <p className="text-4xl tabular-nums">{secs}s</p>
      {isImpostor ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (submitted) return;
            const fd = new FormData(e.currentTarget);
            const guess = String(fd.get("guess") ?? "");
            if (!guess.trim()) return;
            setSubmitted(true);
            onGuess(guess);
          }}
        >
          <p className="text-sm text-[var(--hh-muted)]">
            Te descubrieron. Adiviná la palabra para ganar.
          </p>
          <input
            name="guess"
            maxLength={40}
            className="hh-input w-full"
            placeholder="¿Cuál era la palabra?"
            autoFocus
            disabled={submitted}
          />
          <button
            type="submit"
            className="hh-btn-primary w-full"
            disabled={submitted}
          >
            {submitted ? "Enviado…" : "Adivinar"}
          </button>
        </form>
      ) : (
        <p className="text-sm text-[var(--hh-muted)]">
          El Impostor intenta adivinar la palabra…
        </p>
      )}
    </div>
  );
}
