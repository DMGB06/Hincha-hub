"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useState } from "react";
import { AvatarThumb } from "@/components/avatar/AvatarThumb";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { SkeletonList } from "@/components/ui/SkeletonList";
import type { AvatarLook } from "@/domain/avatar";
import { api } from "@/lib/client-api";
import { getPageCache, setPageCache } from "@/lib/page-cache";
import {
  formatDuration,
  GAME_OPTIONS,
  type RankingsGameSlug,
} from "@/lib/profile-ui";

type LeaderboardRow = {
  rank: number;
  profileId: string;
  alias: string;
  avatarKey: string | null;
  avatarLook: AvatarLook | null;
  level: number;
  bestScore: number;
  durationMs: number;
  updatedAt: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error"; message: string }
  | { status: "ready"; rows: LeaderboardRow[] };

export default function RankingsPage() {
  const [gameSlug, setGameSlug] = useState<RankingsGameSlug>("trivia_speed");
  const [state, setState] = useState<LoadState>({ status: "loading" });

  const load = useCallback(async (slug: RankingsGameSlug, silent = false) => {
    if (!silent) setState({ status: "loading" });
    try {
      const rows = await api<LeaderboardRow[]>(
        `/api/leaderboards/${slug}?limit=20`,
      );
      setPageCache(`rankings:${slug}`, rows);
      setState(rows.length === 0 ? { status: "empty" } : { status: "ready", rows });
    } catch (err) {
      if (!silent) {
        setState({
          status: "error",
          message:
            err instanceof Error ? err.message : "No se pudieron cargar rankings.",
        });
      }
    }
  }, []);

  // useLayoutEffect: las pestañas ya visitadas se pintan al instante desde
  // caché y el fetch de fondo actualiza en silencio.
  useLayoutEffect(() => {
    const cached = getPageCache<LeaderboardRow[]>(`rankings:${gameSlug}`);
    if (cached) {
      setState(
        cached.length === 0 ? { status: "empty" } : { status: "ready", rows: cached },
      );
    }
    void load(gameSlug, Boolean(cached));
  }, [gameSlug, load]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8 md:max-w-3xl md:px-8">
      <div className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="text-sm text-[var(--hh-muted)] hover:text-[var(--hh-text)]"
        >
          ← Volver
        </Link>
        <span className="hh-font-display text-sm tracking-wide text-[var(--hh-muted)]">
          HINCHA HUB
        </span>
      </div>

      <div className="hh-animate-in flex flex-1 flex-col gap-6">
        <div>
          <h1 className="hh-font-display text-3xl tracking-wide text-[var(--hh-text)]">
            Leaderboards
          </h1>
          <p className="mt-2 text-[var(--hh-muted)]">
            Mejores scores publicados con cuenta.
          </p>
        </div>

        <div className="space-y-3">
          <div
            role="tablist"
            aria-label="Juego"
            className="hidden flex-wrap gap-2 sm:flex"
          >
            {GAME_OPTIONS.map((game) => {
              const selected = game.slug === gameSlug;
              return (
                <button
                  key={game.slug}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={
                    selected
                      ? "rounded-full bg-[var(--hh-grass)] px-3 py-2 text-sm font-semibold text-[var(--hh-on-primary)]"
                      : "rounded-full border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] px-3 py-2 text-sm text-[var(--hh-muted)]"
                  }
                  onClick={() => setGameSlug(game.slug)}
                >
                  {game.label}
                </button>
              );
            })}
          </div>
          <label className="block text-sm text-[var(--hh-muted)] sm:hidden">
            Juego
            <select
              className="mt-2 w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3 text-[var(--hh-text)]"
              value={gameSlug}
              onChange={(e) => setGameSlug(e.target.value as RankingsGameSlug)}
            >
              {GAME_OPTIONS.map((game) => (
                <option key={game.slug} value={game.slug}>
                  {game.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-[var(--hh-muted)]" aria-live="polite">
            {state.status === "loading" ? "Actualizando…" : null}
          </p>
          <button
            type="button"
            className="text-sm text-[var(--hh-muted)] underline-offset-4 hover:text-[var(--hh-text)] hover:underline"
            onClick={() => void load(gameSlug)}
            disabled={state.status === "loading"}
          >
            Actualizar
          </button>
        </div>

        {state.status === "loading" ? (
          <SkeletonList rows={6} label="Cargando ranking…" />
        ) : null}

        {state.status === "error" ? (
          <div className="space-y-3" role="alert">
            <p className="text-sm text-[var(--hh-danger)]">{state.message}</p>
            <button
              type="button"
              className="hh-btn-secondary"
              onClick={() => void load(gameSlug)}
            >
              Reintentar
            </button>
          </div>
        ) : null}

        {state.status === "empty" ? (
          <p className="text-[var(--hh-muted)]">
            Todavía no hay scores publicados para este juego. Activá tu perfil y
            jugá Solo.
          </p>
        ) : null}

        {state.status === "ready" ? (
          <ol className="space-y-2">
            {state.rows.map((row) => (
              <li
                key={row.profileId}
                className="flex items-center gap-3 rounded-xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] px-3 py-3"
              >
                <span className="hh-font-mono w-7 shrink-0 text-sm text-[var(--hh-muted)]">
                  {row.rank}
                </span>
                <AvatarThumb
                  look={row.avatarLook}
                  size={48}
                  label={`Avatar de ${row.alias}`}
                  className="shrink-0 overflow-hidden rounded-lg bg-[var(--hh-surface)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-[var(--hh-text)]">
                    {row.alias}
                  </span>
                  <span className="text-xs text-[var(--hh-muted)]">
                    Nivel {row.level} · {formatDuration(row.durationMs)}
                  </span>
                </span>
                <span className="hh-font-display shrink-0 text-[var(--hh-warm)]">
                  {row.bestScore}
                </span>
              </li>
            ))}
          </ol>
        ) : null}

        <Link href="/perfil" className="hh-btn-secondary">
          Mi perfil
        </Link>
      </div>

      <SiteFooter />
    </main>
  );
}
