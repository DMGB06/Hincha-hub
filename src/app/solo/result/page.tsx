"use client";

import Link from "next/link";
import { useLayoutEffect, useState } from "react";
import { SiteFooter } from "@/components/legal/SiteFooter";

type Result = {
  score: number;
  durationMs: number;
  breakdown: { correct: number; total: number };
  showSaveCta: boolean;
  mode: string;
  gameSlug: string;
  bestScoreToday: number | null;
};

function readResult(): Result | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("hh_solo_result");
    return raw ? (JSON.parse(raw) as Result) : null;
  } catch {
    return null;
  }
}

export default function SoloResultPage() {
  const [result, setResult] = useState<Result | null>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    setResult(readResult());
    setReady(true);
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8">
      <div className="mb-8 flex items-center justify-between">
        <Link
          href="/solo"
          className="text-sm text-[var(--hh-muted)] hover:text-[var(--hh-text)]"
        >
          ← Catálogo
        </Link>
        <span className="hh-font-display text-sm text-[var(--hh-warm)]">
          Resultado
        </span>
      </div>

      <div className="hh-animate-in flex flex-1 flex-col justify-center gap-6 text-center">
        {!ready ? (
          <p className="text-[var(--hh-muted)]">Cargando…</p>
        ) : !result ? (
          <>
            <p className="text-[var(--hh-muted)]">No hay resultado para mostrar.</p>
            <Link href="/solo" className="hh-btn-primary">
              Ir al catálogo
            </Link>
          </>
        ) : (
          <>
            <p className="hh-chip-warm mx-auto w-fit">
              {result.mode === "daily" ? "Daily" : "Practice"}
            </p>
            <h1 className="hh-font-display text-4xl text-[var(--hh-text)]">
              ¡Buena partida!
            </h1>
            <p className="hh-font-display text-5xl text-[var(--hh-warm)]">
              {result.score}
              <span className="ml-2 text-2xl text-[var(--hh-muted)]">pts</span>
            </p>
            <p className="text-[var(--hh-muted)]">
              {result.breakdown.correct}/{result.breakdown.total} aciertos ·{" "}
              {Math.round(result.durationMs / 1000)}s
            </p>
            {result.mode === "daily" && result.bestScoreToday != null ? (
              <p className="text-sm text-[var(--hh-muted)]">
                Mejor score de hoy: {result.bestScoreToday}
              </p>
            ) : null}
            {result.showSaveCta ? (
              <p className="text-sm text-[var(--hh-muted)]">
                Creá cuenta más adelante para guardar tu récord en el ranking.
              </p>
            ) : null}
            <div className="flex flex-col gap-3 pt-2">
              <Link
                href={
                  result.mode === "daily"
                    ? "/solo/daily"
                    : `/solo/${result.gameSlug}`
                }
                className="hh-btn-primary"
              >
                {result.mode === "daily" ? "Reintentar Daily" : "Otra Practice"}
              </Link>
              <Link href="/solo" className="hh-btn-secondary">
                Ver catálogo
              </Link>
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}
