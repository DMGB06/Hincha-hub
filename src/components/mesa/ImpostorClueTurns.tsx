"use client";

type Clue = {
  memberId: string;
  text: string | null;
  spoken: boolean;
  at: number;
  round: number;
};

type Member = { id: string; nick: string };

type Props = {
  members: Member[];
  clues: Clue[];
  currentTurnMemberId: string | null;
  turnOrder: string[];
  clueChannel: "spoken" | "typed";
  endsAt: number | null;
  now: number;
  memberId: string;
  isHost: boolean;
  isGhost: boolean;
  clueRound: number;
  onSubmitClue: (text: string) => void;
  onAdvanceTurn: () => void;
};

export function ImpostorClueTurns({
  members,
  clues,
  currentTurnMemberId,
  turnOrder,
  clueChannel,
  endsAt,
  now,
  memberId,
  isHost,
  isGhost,
  clueRound,
  onSubmitClue,
  onAdvanceTurn,
}: Props) {
  const secs = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  const currentNick =
    members.find((m) => m.id === currentTurnMemberId)?.nick ?? "…";
  const myTurn = currentTurnMemberId === memberId && !isGhost;
  const roundClues = clues.filter((c) => c.round === clueRound);
  const currentIndex = turnOrder.indexOf(currentTurnMemberId ?? "");

  return (
    <div className="space-y-4">
      <h2 className="hh-font-display text-2xl">Pistas · ronda {clueRound}</h2>
      <p className="text-4xl tabular-nums">{secs}s</p>
      <p className="text-sm text-[var(--hh-muted)]">
        Turno de <span className="text-[var(--hh-text)]">{currentNick}</span>
        {myTurn ? " (vos)" : ""}
      </p>

      {turnOrder.length > 0 && (
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-2 text-xs text-[var(--hh-muted)]">
          {turnOrder.map((id, i) => {
            const nick = members.find((m) => m.id === id)?.nick ?? "…";
            const isCurrent = i === currentIndex;
            const done = currentIndex >= 0 && i < currentIndex;
            return (
              <li key={id} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden>→</span>}
                <span
                  className={
                    isCurrent
                      ? "rounded-full bg-[var(--hh-warm)]/15 px-2 py-0.5 font-medium text-[var(--hh-warm)]"
                      : done
                        ? "px-1 line-through opacity-50"
                        : "px-1"
                  }
                >
                  {i + 1}. {nick}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {roundClues.length > 0 && (
        <ul className="space-y-2">
          {roundClues.map((c) => {
            const nick =
              members.find((m) => m.id === c.memberId)?.nick ?? c.memberId;
            return (
              <li
                key={`${c.memberId}-${c.at}`}
                className="rounded-xl bg-[var(--hh-surface)] px-4 py-3 text-sm"
              >
                <span className="font-medium">{nick}</span>
                {c.spoken
                  ? " · habló"
                  : c.text
                    ? `: “${c.text}”`
                    : " · pasó"}
              </li>
            );
          })}
        </ul>
      )}

      {isGhost && (
        <p className="text-sm text-[var(--hh-muted)]">
          Fantasma: solo mirás.
        </p>
      )}

      {myTurn && clueChannel === "typed" && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const text = String(fd.get("clue") ?? "");
            if (text.trim()) onSubmitClue(text);
            e.currentTarget.reset();
          }}
        >
          <input
            name="clue"
            maxLength={80}
            className="hh-input w-full"
            placeholder="Tu pista (sin decir la palabra)"
            autoFocus
          />
          <button type="submit" className="hh-btn-primary w-full">
            Enviar pista
          </button>
        </form>
      )}

      {clueChannel === "spoken" &&
        !isGhost &&
        (myTurn || isHost) && (
          <button
            type="button"
            className="hh-btn-primary w-full"
            onClick={onAdvanceTurn}
          >
            {myTurn ? "Ya dije mi pista" : "Avanzar turno"}
          </button>
        )}
    </div>
  );
}
