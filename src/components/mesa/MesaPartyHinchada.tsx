"use client";

import {
  DuelistBadge,
  PodiumList,
  PrendaPanel,
  RaceQuestion,
  ScoreStrip,
  TimerChip,
  type MemberInfo,
  type PublicPartyState,
} from "@/components/mesa/party-shared";

type Props = {
  party: PublicPartyState;
  members: MemberInfo[];
  myId: string;
  now: number;
  onAnswer: (itemId: string, choiceIndex: number) => void;
  onConfirmPrenda: () => void;
};

/** Marcador grande Local vs Visitante. */
function TeamScoreboard({
  hinchada,
  byId,
}: {
  hinchada: NonNullable<PublicPartyState["hinchada"]>;
  byId: Map<string, MemberInfo>;
}) {
  return (
    <div className="mb-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      <div className="rounded-2xl border border-[rgba(37,99,235,0.45)] bg-[rgba(37,99,235,0.12)] px-3 py-3 text-center">
        <p className="text-[10px] uppercase tracking-[0.25em] text-blue-300">
          Local
        </p>
        <p className="hh-font-display text-4xl tabular-nums text-blue-200">
          {hinchada.teamScores.local}
        </p>
        <p className="mt-1 truncate text-xs text-[var(--hh-muted)]">
          {hinchada.local.map((id) => byId.get(id)?.nick ?? "?").join(" · ")}
        </p>
      </div>
      <span className="hh-font-display text-xl text-[var(--hh-warm)]">VS</span>
      <div className="rounded-2xl border border-[rgba(220,38,38,0.45)] bg-[rgba(220,38,38,0.12)] px-3 py-3 text-center">
        <p className="text-[10px] uppercase tracking-[0.25em] text-red-300">
          Visitante
        </p>
        <p className="hh-font-display text-4xl tabular-nums text-red-200">
          {hinchada.teamScores.visitante}
        </p>
        <p className="mt-1 truncate text-xs text-[var(--hh-muted)]">
          {hinchada.visitante.map((id) => byId.get(id)?.nick ?? "?").join(" · ")}
        </p>
      </div>
    </div>
  );
}

/**
 * Hinchada vs Hinchada: dos equipos, postas 1v1 en vivo, marcador de equipo
 * y puntos individuales por ganar tu posta.
 */
export function MesaPartyHinchada({
  party,
  members,
  myId,
  now,
  onAnswer,
  onConfirmPrenda,
}: Props) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const h = party.hinchada;
  const [a, b] = party.duelists;
  const iAmOnPitch = party.duelists.includes(myId);
  const myTeam =
    h && h.local.includes(myId)
      ? "local"
      : h && h.visitante.includes(myId)
        ? "visitante"
        : null;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--hh-warm)]">
            Hinchada vs Hinchada
          </p>
          <p className="hh-font-display text-xl">
            {party.phase === "prenda"
              ? "Prenda del Hincha"
              : party.phase === "podium"
                ? "Podio final"
                : h?.overtime
                  ? "¡Alargue!"
                  : `Posta ${(h?.postaIndex ?? 0) + 1} de ${h?.postasTotal ?? 1}`}
          </p>
        </div>
        <TimerChip endsAt={party.endsAt} now={now} />
      </div>

      {h && party.phase !== "podium" && party.phase !== "prenda" && (
        <TeamScoreboard hinchada={h} byId={byId} />
      )}

      {party.phase === "intro" && (
        <div className="hh-anim-seat-pop flex flex-col items-center py-4">
          <p className="mb-4 text-sm text-[var(--hh-muted)]">
            {h?.overtime
              ? "Empate: una posta más decide el partido."
              : "En cancha"}
          </p>
          <div className="flex items-center justify-center gap-6">
            <DuelistBadge
              member={byId.get(a ?? "")}
              highlight={a === myId}
              sub={
                h?.local.includes(a ?? "") ? "Local" : "Visitante"
              }
            />
            <span className="hh-font-display text-3xl text-[var(--hh-warm)]">
              VS
            </span>
            <DuelistBadge
              member={byId.get(b ?? "")}
              highlight={b === myId}
              sub={
                h?.local.includes(b ?? "") ? "Local" : "Visitante"
              }
            />
          </div>
          {myTeam && !iAmOnPitch && (
            <p className="mt-4 text-sm text-[var(--hh-muted)]">
              Tu hinchada ({myTeam === "local" ? "Local" : "Visitante"}) te
              necesita en el banquillo… por ahora.
            </p>
          )}
        </div>
      )}

      {party.phase === "question" && party.question && (
        <div>
          <div className="mb-4 flex items-center justify-center gap-4">
            {party.duelists.map((id) => (
              <DuelistBadge
                key={id}
                member={byId.get(id)}
                size={40}
                highlight={id === myId}
                sub={
                  party.answeredIds.includes(id) ? "respondió" : "pensando…"
                }
              />
            ))}
          </div>
          <RaceQuestion
            key={party.question.id}
            party={party}
            isDuelist={iAmOnPitch}
            onAnswer={onAnswer}
          />
          {!iAmOnPitch && (
            <p className="mt-4 text-center text-sm text-[var(--hh-muted)]">
              El primero en acertar suma un gol para su hinchada.
            </p>
          )}
        </div>
      )}

      {party.phase === "reveal" && (
        <div className="py-4 text-center">
          {party.lastResult?.winnerId ? (
            <>
              <p className="text-xs uppercase tracking-[0.3em] text-[var(--hh-muted)]">
                ¡Gol de{" "}
                {h?.local.includes(party.lastResult.winnerId)
                  ? "Local"
                  : "Visitante"}
                !
              </p>
              <div className="hh-anim-seat-pop mt-4 flex justify-center">
                <DuelistBadge
                  member={byId.get(party.lastResult.winnerId)}
                  size={72}
                  highlight
                  sub="+100 pts"
                />
              </div>
            </>
          ) : (
            <>
              <p className="hh-font-display text-2xl">Nadie acertó 😬</p>
              <p className="mt-2 text-sm text-[var(--hh-muted)]">
                Posta sin gol. El marcador no se mueve.
              </p>
            </>
          )}
        </div>
      )}

      {party.phase === "podium" && h && (
        <div>
          <div className="mb-6 text-center">
            {h.teamScores.local === h.teamScores.visitante ? (
              <p className="hh-font-display text-2xl">Empate final 🤝</p>
            ) : (
              <p className="hh-font-display text-2xl text-[var(--hh-warm)]">
                Gana{" "}
                {h.teamScores.local > h.teamScores.visitante
                  ? "Local"
                  : "Visitante"}{" "}
                {Math.max(h.teamScores.local, h.teamScores.visitante)}–
                {Math.min(h.teamScores.local, h.teamScores.visitante)}
              </p>
            )}
          </div>
          <PodiumList members={members} scores={party.scores} />
        </div>
      )}

      {party.phase === "prenda" && party.prenda && (
        <PrendaPanel
          prenda={party.prenda}
          byId={byId}
          myId={myId}
          onConfirm={onConfirmPrenda}
        />
      )}

      {party.phase !== "podium" && party.phase !== "prenda" && (
        <ScoreStrip members={members} scores={party.scores} />
      )}
    </div>
  );
}
