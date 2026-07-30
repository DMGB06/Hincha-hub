"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SiteFooter } from "@/components/legal/SiteFooter";
import { api } from "@/lib/client-api";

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

export default function SoloCatalogPage() {
  const [guest, setGuest] = useState<Guest | null>(null);
  const [nickInput, setNickInput] = useState("");
  const [games, setGames] = useState<Game[]>([]);
  const [daily, setDaily] = useState<DailyInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const bootstrap = useCallback(async () => {
    try {
      const [session, catalog] = await Promise.all([
        api<Guest>("/api/guest/session", {
          method: "POST",
          body: "{}",
        }),
        api<{ games: Game[] }>("/api/solo/catalog"),
      ]);
      setGuest(session);
      if (session.nick) setNickInput(session.nick);
      setGames(catalog.games);
      const d = await api<DailyInfo>("/api/solo/daily");
      setDaily(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cargar");
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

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
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-8 pt-8">
      <div className="mb-8 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="text-sm text-[var(--hh-muted)] hover:text-[var(--hh-text)]"
        >
          ← Volver
        </Link>
        <span className="hh-font-display text-sm tracking-wide text-[var(--hh-warm)]">
          HINCHA HUB
        </span>
      </div>

      <div className="hh-animate-in flex flex-1 flex-col gap-6">
        <div>
          <p className="hh-chip-warm mb-3 w-fit">Solo</p>
          <h1 className="hh-font-display text-3xl tracking-wide text-[var(--hh-text)]">
            Jugar solo
          </h1>
          <p className="mt-2 text-[var(--hh-muted)]">
            Practice cuando quieras · Daily una vez al día (mejor score cuenta).
          </p>
        </div>

        {error ? <p className="text-sm text-[var(--hh-danger)]">{error}</p> : null}

        {needsNick ? (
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
                Hola, <span className="text-[var(--hh-text)]">{guest.nick}</span>
              </p>
            ) : null}

            {daily ? (
              <Link
                href="/solo/daily"
                className="hh-banner block transition hover:brightness-110"
              >
                <span>
                  <span className="block font-semibold text-[var(--hh-text)]">
                    Juego del día
                  </span>
                  <span className="text-[var(--hh-muted)]">
                    {daily.gameSlug === "trivia_speed"
                      ? "Trivia Speed"
                      : "Este o Aquel"}
                    {daily.bestScoreToday != null
                      ? ` · mejor hoy: ${daily.bestScoreToday}`
                      : ""}
                  </span>
                </span>
                <span className="text-[var(--hh-muted)]">→</span>
              </Link>
            ) : null}

            <div className="space-y-2">
              {games.map((g) => (
                <Link
                  key={g.slug}
                  href={`/solo/${g.slug}`}
                  className="flex items-center justify-between rounded-2xl border border-[var(--hh-line)] bg-[var(--hh-bg-elev)] px-4 py-4 transition hover:border-white/25"
                >
                  <span>
                    <span className="block font-semibold text-[var(--hh-text)]">
                      {g.nameEs}
                    </span>
                    <span className="text-sm text-[var(--hh-muted)]">
                      {g.descriptionEs} · ~{g.targetDurationSec}s
                    </span>
                  </span>
                  <span className="text-[var(--hh-muted)]">›</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}
