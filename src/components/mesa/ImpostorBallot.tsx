"use client";

type Member = { id: string; nick: string; alive: boolean; isGhost: boolean };

type Props = {
  members: Member[];
  voteOptions: string[];
  votedMemberIds: string[];
  memberId: string;
  endsAt: number | null;
  now: number;
  isGhost: boolean;
  onVote: (target: string) => void;
};

export function ImpostorBallot({
  members,
  voteOptions,
  votedMemberIds,
  memberId,
  endsAt,
  now,
  isGhost,
  onVote,
}: Props) {
  const secs = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  const already = votedMemberIds.includes(memberId);
  const living = members.filter((m) => m.alive && !m.isGhost);

  return (
    <div className="space-y-4">
      <h2 className="hh-font-display text-2xl">Votación</h2>
      <p className="text-4xl tabular-nums">{secs}s</p>
      {isGhost ? (
        <p className="text-sm text-[var(--hh-muted)]">
          Fantasma: no podés votar.
        </p>
      ) : already ? (
        <p className="text-sm text-[var(--hh-muted)]">Voto enviado. Esperá…</p>
      ) : (
        <div className="space-y-2">
          {living
            .filter((m) => voteOptions.includes(m.id))
            .map((m) => (
              <button
                key={m.id}
                type="button"
                className="hh-btn-secondary w-full"
                onClick={() => onVote(m.id)}
              >
                Expulsar a {m.nick}
              </button>
            ))}
          {voteOptions.includes("SKIP") && (
            <button
              type="button"
              className="hh-btn-primary w-full"
              onClick={() => onVote("SKIP")}
            >
              Saltar
            </button>
          )}
        </div>
      )}
      <p className="text-xs text-[var(--hh-muted)]">
        Votaron {votedMemberIds.length}/{living.length}
      </p>
    </div>
  );
}
