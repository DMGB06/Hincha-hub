"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useState } from "react";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { GamePreview } from "@/components/solo/GamePreview";
import { SkeletonCardGrid } from "@/components/ui/SkeletonCardGrid";
import { api } from "@/lib/client-api";
import { getPageCache, setPageCache } from "@/lib/page-cache";
import { gameLabel } from "@/lib/profile-ui";

type Game = {
  slug: string;
  nameEs: string;
  descriptionEs: string;
  enabledSolo: boolean;
  targetDurationSec: number;
};

type DailyInfo = {
  challengeDate: string;
  timezone: string;
  gameSlug: string;
  seedHash: string;
  bestScoreToday: number | null;
};

type Guest = { guestId: string; nick: string | null };

type BootstrapData = { guest: Guest; games: Game[]; daily: DailyInfo };

const CACHE_KEY = "solo:bootstrap";

export default function SoloCatalogPage() {
  const [guest, setGuest] = useState<Guest | null>(null);
  const [nickInput, setNickInput] = useState("");
  const [games, setGames] = useState<Game[]>([]);
  const [daily, setDaily] = useState<DailyInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const applyData = useCallback((data: BootstrapData) => {
    setGuest(data.guest);
    if (data.guest.nick) setNickInput(data.guest.nick);
    setGames(data.games);
    setDaily(data.daily);
  }, []);

  const bootstrap = useCallback(
    async (silent: boolean) => {
      try {
        if (!silent) setLoading(true);
        const data = await api<BootstrapData>("/api/solo/bootstrap", {
          method: "POST",
          body: "{}",
        });
        setPageCache(CACHE_KEY, data);
        applyData(data);
      } catch (e) {
        if (!silent) {
          setError(e instanceof Error ? e.message : "Error al cargar");
        }
      } finally {
        setLoading(false);
      }
    },
    [applyData],
  );

  // useLayoutEffect: si hay datos en caché se pintan ANTES del primer paint
  // (sin "Cargando catálogo…") y el fetch de fondo los refresca en silencio.
  useLayoutEffect(() => {
    const cached = getPageCache<BootstrapData>(CACHE_KEY);
    if (cached) {
      applyData(cached);
      setLoading(false);
    }
    void bootstrap(Boolean(cached));
  }, [applyData, bootstrap]);

  async function saveNick(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await api<Guest>("/api/guest/nick", {
        method: "PATCH",
        body: JSON.stringify({ nick: nickInput }),
      });
      setGuest(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nick inválido");
    } finally {
      setBusy(false);
    }
  }

  const needsNick = Boolean(guest && !guest.nick);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8 md:max-w-5xl md:px-8">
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
            Jugar solo
          </h1>
          <p className="mt-2 text-[var(--hh-muted)]">
            Practice cuando quieras · Daily una vez al día (mejor score cuenta).
          </p>
        </div>

        {error ? <p className="text-sm text-[var(--hh-danger)]">{error}</p> : null}

        {loading ? (
          <SkeletonCardGrid count={8} label="Cargando catálogo…" />
        ) : needsNick ? (
          <form
            onSubmit={saveNick}
            className="space-y-3 rounded-2xl bg-[var(--hh-bg-elev)] p-4"
          >
            <label className="block text-sm text-[var(--hh-muted)]">
              ¿Cómo te llamamos?
              <input
                value={nickInput}
                onChange={(e) => setNickInput(e.target.value)}
                maxLength={16}
                className="mt-2 w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-bg)] px-3 py-3 text-[var(--hh-text)] outline-none focus:border-[var(--hh-warm)]"
                placeholder="Hincha12"
                autoFocus
              />
            </label>
            <button type="submit" className="hh-btn-primary" disabled={busy}>
              Entrar a jugar
            </button>
          </form>
        ) : (
          <>
            {guest?.nick ? (
              <p className="text-sm text-[var(--hh-muted)]">
                Hola,{" "}
                <span className="text-[var(--hh-text)]">{guest.nick}</span>
              </p>
            ) : null}

            {daily ? (
              <Link
                href="/solo/daily"
                className="group mx-auto flex w-full overflow-hidden rounded-2xl border border-[rgba(245,230,163,0.35)] bg-[var(--hh-bg-elev)] transition hover:border-[var(--hh-warm)] md:max-w-2xl"
              >
                <span className="block w-28 shrink-0 self-stretch bg-[radial-gradient(ellipse_at_center,rgba(245,230,163,0.08),transparent_70%)] p-2.5">
                  <GamePreview slug={daily.gameSlug} />
                </span>
                <span className="flex flex-1 flex-col justify-center gap-1 border-l border-[var(--hh-line)] px-4 py-3.5">
                  <span className="hh-chip-warm w-fit text-[10px]">
                    Juego del día
                  </span>
                  <span className="font-semibold text-[var(--hh-text)]">
                    {gameLabel(daily.gameSlug)}
                  </span>
                  <span className="text-xs text-[var(--hh-muted)]">
                    {daily.bestScoreToday != null
                      ? `Mejor hoy: ${daily.bestScoreToday} · jugalo de nuevo`
                      : "Todavía no jugaste hoy"}
                  </span>
                </span>
                <span className="flex items-center pr-4 text-[var(--hh-muted)] transition group-hover:text-[var(--hh-warm)]">
                  →
                </span>
              </Link>
            ) : null}

            <div>
              <h2 className="hh-font-display mb-3 text-lg tracking-wide text-[var(--hh-text)] md:mb-5 md:text-center md:text-2xl">
                Elegí tu juego
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
                {games.map((g) => (
                  <Link
                    key={g.slug}
                    href={`/solo/${g.slug}`}
                    className="group overflow-hidden rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] transition hover:-translate-y-0.5 hover:border-[var(--hh-warm)]"
                  >
                    <span className="block h-28 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.05),transparent_65%)] p-3 md:h-36 md:p-4">
                      <GamePreview slug={g.slug} />
                    </span>
                    <span className="block border-t border-[var(--hh-line)] bg-[var(--hh-surface)] px-3 py-2.5 text-center">
                      <span className="hh-font-display block text-sm tracking-[0.2em] text-[var(--hh-text)] transition group-hover:text-[var(--hh-warm)]">
                        JUGAR
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-[var(--hh-muted)]">
                        {g.nameEs} · ~{g.targetDurationSec}s
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}
