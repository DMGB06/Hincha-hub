"use client";

import { type FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/client-api";
import { usePreferredNick } from "@/hooks/usePreferredNick";
import { saveMesaSession } from "@/lib/mesa-session";

type JoinRes = {
  code: string;
  memberId: string;
  roomToken: string;
  party: { host: string; room: string };
};

export default function MesaUnirsePage() {
  const router = useRouter();
  const { nick, setNick, fromAccount } = usePreferredNick();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    router.prefetch("/mesa");
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await api<JoinRes>("/api/rooms/join", {
        method: "POST",
        body: JSON.stringify({ code, nick }),
      });
      saveMesaSession(data.code, {
        memberId: data.memberId,
        roomToken: data.roomToken,
        partyHost: data.party.host,
      });
      const href = `/mesa/${data.code}`;
      router.prefetch(href);
      router.replace(href);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo unir");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 md:max-w-lg">
      <Link href="/" className="mb-8 text-sm text-[var(--hh-muted)]">
        ← Volver
      </Link>
      <h1 className="hh-font-display text-4xl">Unirse</h1>
      <p className="mt-2 text-[var(--hh-muted)]">Entrá con el código de la mesa.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block text-sm text-[var(--hh-muted)]">
          Código
          <input
            className="mt-2 w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3 uppercase text-[var(--hh-text)]"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="GOL-XXXX"
            required
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <label className="block text-sm text-[var(--hh-muted)]">
          Tu nick
          <input
            className="mt-2 w-full rounded-xl border border-[var(--hh-line)] bg-[var(--hh-surface)] px-4 py-3 text-[var(--hh-text)]"
            value={nick}
            onChange={(e) => setNick(e.target.value)}
            minLength={3}
            maxLength={16}
            required
            autoComplete="nickname"
          />
        </label>
        {fromAccount ? (
          <p className="text-xs text-[var(--hh-muted)]">
            Usamos tu usuario de la cuenta; podés cambiarlo solo para esta mesa.
          </p>
        ) : null}
        {error && <p className="text-sm text-[var(--hh-danger)]">{error}</p>}
        <button type="submit" className="hh-btn-primary w-full" disabled={loading}>
          {loading ? "Entrando…" : "Entrar a la mesa"}
        </button>
      </form>
      <Link
        href="/mesa"
        className="mt-6 text-center text-sm text-[var(--hh-muted)] underline-offset-4 hover:underline"
      >
        Crear mesa nueva
      </Link>
    </main>
  );
}
