"use client";

type VoteResult = {
  ejectedMemberId: string | null;
  ejectedNick: string | null;
  ejectedWasImpostor: boolean | null;
  reason: string;
};

type Props = {
  result: VoteResult | null;
  endsAt: number | null;
  now: number;
  phase: string;
};

export function ImpostorEjectReveal({ result, endsAt, now, phase }: Props) {
  const secs = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  if (!result) {
    return (
      <div>
        <h2 className="hh-font-display text-2xl">Resultado</h2>
        <p className="mt-2 text-[var(--hh-muted)]">Resolviendo…</p>
      </div>
    );
  }

  let title = "Nadie expulsado";
  let detail = "Empate, salto o sin votos. Sigue otra ronda de pistas.";
  if (result.ejectedMemberId && result.ejectedNick) {
    title = `${result.ejectedNick} expulsado`;
    if (result.ejectedWasImpostor === true) {
      detail =
        phase === "final_guess"
          ? "¡Era el Impostor! Tiene un intento para adivinar la palabra."
          : "Era el Impostor.";
    } else if (result.ejectedWasImpostor === false) {
      detail = "Era inocente. Sigue el juego…";
    }
  }

  return (
    <div className="space-y-3">
      <h2 className="hh-font-display text-2xl">{title}</h2>
      <p className="text-[var(--hh-muted)]">{detail}</p>
      {phase === "vote_results" && (
        <p className="text-sm tabular-nums text-[var(--hh-muted)]">{secs}s</p>
      )}
    </div>
  );
}
