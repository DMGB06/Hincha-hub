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
  endsAt: number | null;
  now: number;
  clues: Clue[];
  members: Member[];
  isGhost: boolean;
};

export function ImpostorDiscussion({
  endsAt,
  now,
  clues,
  members,
  isGhost,
}: Props) {
  const secs = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  return (
    <div className="space-y-4">
      <h2 className="hh-font-display text-2xl">Discusión</h2>
      <p className="text-4xl tabular-nums">{secs}s</p>
      <p className="text-sm text-[var(--hh-muted)]">
        ¿Quién no conocía la palabra? Luego se vota.
      </p>
      {clues.length > 0 && (
        <ul className="space-y-2">
          {clues.map((c) => {
            const nick =
              members.find((m) => m.id === c.memberId)?.nick ?? c.memberId;
            return (
              <li
                key={`${c.memberId}-${c.at}`}
                className="rounded-xl bg-[var(--hh-surface)] px-4 py-3 text-sm"
              >
                R{c.round} · {nick}
                {c.spoken ? " · habló" : c.text ? `: “${c.text}”` : ""}
              </li>
            );
          })}
        </ul>
      )}
      {isGhost && (
        <p className="text-sm text-[var(--hh-muted)]">
          Fantasma: mirás, no votás.
        </p>
      )}
    </div>
  );
}
