"use client";

type Member = {
  id: string;
  nick: string;
  role?: "impostor" | "crew";
  isGhost?: boolean;
};

type Props = {
  factionWinner: "crew" | "impostor" | null;
  members: Member[];
  secretWord: string | null;
  finalGuess: string | null;
  onHome: () => void;
};

export function ImpostorFinish({
  factionWinner,
  members,
  secretWord,
  finalGuess,
  onHome,
}: Props) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[var(--hh-muted)]">Fin de partida</p>
        <h1 className="hh-font-display text-3xl">
          {factionWinner === "impostor"
            ? "Gana el Impostor"
            : factionWinner === "crew"
              ? "Gana el grupo"
              : "Mesa cerrada"}
        </h1>
      </div>

      {secretWord && (
        <p className="rounded-xl bg-[var(--hh-surface)] px-4 py-3">
          Palabra: <strong>{secretWord}</strong>
          {finalGuess ? ` · intento: “${finalGuess}”` : ""}
        </p>
      )}

      <ul className="space-y-2">
        {members.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between rounded-xl bg-[var(--hh-surface)] px-4 py-3"
          >
            <span>
              {m.nick}
              {m.role
                ? ` · ${m.role === "impostor" ? "Impostor" : "Informado"}`
                : ""}
              {m.isGhost ? " · fantasma" : ""}
            </span>
          </li>
        ))}
      </ul>

      <button type="button" className="hh-btn-primary w-full" onClick={onHome}>
        Volver al inicio
      </button>
    </div>
  );
}
