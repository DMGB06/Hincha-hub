"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useState } from "react";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { SkeletonLines } from "@/components/ui/SkeletonLines";
import { gameLabel } from "@/lib/profile-ui";

type Result = {
  score: number;
  durationMs: number;
  breakdown: { correct: number; total: number };
  showSaveCta: boolean;
  profileActive?: boolean;
  profileAlias?: string | null;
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
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  useLayoutEffect(() => {
    setResult(readResult());
    setReady(true);
  }, []);

  const shareText = useCallback(() => {
    if (!result) return "";
    return `Jugué ${gameLabel(result.gameSlug)} en HINCHA HUB: ${result.score} pts`;
  }, [result]);

  async function onShare() {
    if (!result) return;
    const text = shareText();
    setShareStatus(null);
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title: "HINCHA HUB", text });
        setShareStatus("Compartido.");
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setShareStatus("Texto copiado al portapapeles.");
        return;
      }
      setShareStatus("No se pudo compartir en este dispositivo.");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setShareStatus(null);
        return;
      }
      setShareStatus("No se pudo compartir. Probá de nuevo.");
    }
  }

  const hasProfile =
    result != null &&
    (result.profileActive === true || result.showSaveCta === false);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8 md:max-w-lg">
      <div className="mb-8 flex items-center justify-between">
        <Link
          href="/solo"
          className="text-sm text-[var(--hh-muted)] hover:text-[var(--hh-text)]"
        >
          ← Catálogo
        </Link>
        <span className="hh-font-display text-sm text-[var(--hh-muted)]">
          Resultado
        </span>
      </div>

      <div className="hh-animate-in flex flex-1 flex-col justify-center gap-6 text-center">
        {!ready ? (
          <SkeletonLines lines={5} label="Cargando resultado…" />
        ) : !result ? (
          <>
            <p className="text-[var(--hh-muted)]">No hay resultado para mostrar.</p>
            <Link href="/solo" className="hh-btn-primary">
              Ir al catálogo
            </Link>
          </>
        ) : (
          <>
            <p className="mx-auto w-fit text-xs uppercase tracking-[0.2em] text-[var(--hh-muted)]">
              {result.mode === "daily" ? "Reto diario" : "Práctica"}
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
              <div className="space-y-2 rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] px-4 py-4 text-left">
                <p className="text-sm text-[var(--hh-text)]">
                  Creá una cuenta (usuario + contraseña) para publicar este
                  score en rankings.
                </p>
                <p className="text-xs text-[var(--hh-muted)]">
                  Sin email. Guardá tu contraseña: no hay recuperación por
                  correo.
                </p>
                <Link href="/perfil/activar" className="hh-btn-primary mt-2">
                  Crear cuenta
                </Link>
                <Link
                  href="/perfil/entrar"
                  className="block text-center text-sm text-[var(--hh-muted)] underline-offset-4 hover:underline"
                >
                  Ya tengo cuenta
                </Link>
              </div>
            ) : null}

            {hasProfile ? (
              <div className="space-y-3 text-sm text-[var(--hh-muted)]">
                <p>
                  Score publicado
                  {result.profileAlias
                    ? ` como ${result.profileAlias}`
                    : ""}
                  .
                </p>
                <Link href="/perfil/avatar" className="hh-btn-secondary">
                  Editar / lucir mi hincha
                </Link>
                <Link
                  href="/rankings"
                  className="inline-block underline-offset-4 hover:text-[var(--hh-text)] hover:underline"
                >
                  Ver rankings
                </Link>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 pt-2">
              <button type="button" className="hh-btn-secondary" onClick={() => void onShare()}>
                Compartir resultado
              </button>
              {shareStatus ? (
                <p role="status" className="text-sm text-[var(--hh-warm)]">
                  {shareStatus}
                </p>
              ) : null}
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
