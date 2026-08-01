"use client";

import { useState } from "react";
import { GamePreview } from "@/components/solo/GamePreview";
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  DIFFICULTY_MULTIPLIER,
  type Difficulty,
} from "@/domain/solo/difficulty";
import { GAME_INTROS } from "@/lib/solo-intros";
import { gameLabel } from "@/lib/profile-ui";

type Props = {
  slug: string;
  mode: "practice" | "daily";
  starting: boolean;
  onStart: (difficulty: Difficulty) => void;
};

/** Pantalla previa al juego: qué es, cómo se juega y un ejemplo. */
export function SoloIntro({ slug, mode, starting, onStart }: Props) {
  const intro = GAME_INTROS[slug];
  const [difficulty, setDifficulty] = useState<Difficulty>("medio");

  return (
    <div className="hh-animate-in mx-auto w-full space-y-5">
      <div className="overflow-hidden rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="h-36 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.06),transparent_65%)] p-4 md:flex md:h-full md:min-h-[320px] md:items-center md:p-6">
          <GamePreview slug={slug} />
        </div>
        <div className="space-y-4 border-t border-[var(--hh-line)] p-5 md:border-l md:border-t-0 md:p-6">
          <div>
            <h1 className="hh-font-display text-2xl tracking-wide text-[var(--hh-text)]">
              {gameLabel(slug)}
            </h1>
            {intro ? (
              <p className="mt-1 text-sm text-[var(--hh-muted)]">
                {intro.tagline}
              </p>
            ) : null}
          </div>

          {intro ? (
            <>
              <ul className="space-y-2">
                {intro.steps.map((step, i) => (
                  <li key={step} className="flex gap-3 text-sm">
                    <span className="hh-font-mono mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--hh-surface)] text-xs text-[var(--hh-warm)]">
                      {i + 1}
                    </span>
                    <span className="text-[var(--hh-text)]">{step}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl border border-dashed border-[var(--hh-line)] bg-[var(--hh-bg)] p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--hh-muted)]">
                  Ejemplo
                </p>
                <p className="text-sm text-[var(--hh-text)]">{intro.example.setup}</p>
                <p className="mt-1.5 text-sm font-semibold text-[var(--hh-warm)]">
                  → {intro.example.answer}
                </p>
              </div>

              <p className="text-xs text-[var(--hh-muted)]">{intro.scoring}</p>
            </>
          ) : null}
        </div>
      </div>

      <div className="mx-auto w-full space-y-4 md:max-w-sm">
        {mode === "practice" ? (
          <div>
            <div className="flex justify-center gap-2">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  aria-pressed={d === difficulty}
                  className={
                    d === difficulty
                      ? "rounded-full border border-[var(--hh-warm)] bg-[var(--hh-warm)]/15 px-4 py-1.5 text-sm font-semibold text-[var(--hh-warm)]"
                      : "rounded-full border border-[var(--hh-line)] px-4 py-1.5 text-sm text-[var(--hh-muted)] transition-colors hover:border-[var(--hh-warm)]/50"
                  }
                >
                  {DIFFICULTY_LABELS[d]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-center text-xs text-[var(--hh-muted)]">
              El score paga ×{DIFFICULTY_MULTIPLIER[difficulty]} en{" "}
              {DIFFICULTY_LABELS[difficulty].toLowerCase()}
            </p>
          </div>
        ) : null}
        <div>
          <button
            type="button"
            className="hh-btn-primary"
            disabled={starting}
            onClick={() => onStart(difficulty)}
          >
            {starting ? "Preparando…" : "¡Jugar!"}
          </button>
          <p className="mt-3 text-center text-xs text-[var(--hh-muted)]">
            El tiempo arranca cuando tocás ¡Jugar!
          </p>
        </div>
      </div>
    </div>
  );
}
