"use client";

import { useState } from "react";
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

export type { PublicPartyState } from "@/components/mesa/party-shared";

type Props = {
  party: PublicPartyState;
  members: MemberInfo[];
  myId: string;
  now: number;
  onBet: (target: string) => void;
  onAnswer: (itemId: string, choiceIndex: number) => void;
  onConfirmPrenda: () => void;
};

/** Apuestas del espectador; se remonta por duelo (key=pairIndex). */
function BetPanel({
  party,
  byId,
  myId,
  onBet,
}: {
  party: PublicPartyState;
  byId: Map<string, MemberInfo>;
  myId: string;
  onBet: (target: string) => void;
}) {
  const [myBet, setMyBet] = useState<string | null>(null);
  const iBet = myBet !== null || party.betPlacedIds.includes(myId);
  return (
    <div>
      <p className="text-center text-lg font-semibold">
        ¿Quién gana este duelo?
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {party.duelists.map((id) => {
          const m = byId.get(id);
          if (!m) return null;
          const chosen = myBet === id;
          return (
            <button
              key={id}
              type="button"
              disabled={iBet}
              className={`flex flex-col items-center rounded-2xl border-2 px-4 py-5 transition ${
                chosen
                  ? "border-[var(--hh-warm)] bg-[rgba(240,177,42,0.12)]"
                  : "border-[var(--hh-line)] bg-[var(--hh-surface)] disabled:opacity-40"
              }`}
              onClick={() => {
                setMyBet(id);
                onBet(id);
              }}
            >
              <DuelistBadge member={m} size={56} highlight={chosen} />
              <span className="mt-2 text-xs uppercase tracking-wide text-[var(--hh-muted)]">
                {chosen ? "Tu apuesta" : "Apostar +50"}
              </span>
            </button>
          );
        })}
      </div>
      {iBet && (
        <p className="mt-4 text-center text-sm text-[var(--hh-muted)]">
          Apuesta sellada. Nadie ve a quién apostaste hasta el final.
        </p>
      )}
    </div>
  );
}

/**
 * Vista completa del Duelo Relámpago: intro con el "VS", apuestas de los
 * espectadores, carrera de pregunta, reveal con puntos y podio final.
 */
export function MesaPartyDuelo({
  party,
  members,
  myId,
  now,
  onBet,
  onAnswer,
  onConfirmPrenda,
}: Props) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const [d1, d2] = party.duelists;
  const iAmDuelist = party.duelists.includes(myId);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--hh-warm)]">
            Duelo Relámpago
          </p>
          <p className="hh-font-display text-xl">
            {party.phase === "prenda"
              ? "Prenda del Hincha"
              : party.phase === "podium"
                ? "Podio final"
                : `Duelo ${party.pairIndex + 1} de ${party.pairsTotal}`}
          </p>
        </div>
        <TimerChip endsAt={party.endsAt} now={now} />
      </div>

      {party.phase === "intro" && (
        <div className="hh-anim-seat-pop flex items-center justify-center gap-6 py-8">
          <DuelistBadge member={byId.get(d1 ?? "")} highlight />
          <span className="hh-font-display text-3xl text-[var(--hh-warm)]">
            VS
          </span>
          <DuelistBadge member={byId.get(d2 ?? "")} highlight />
        </div>
      )}

      {party.phase === "bet" && (
        <div>
          {iAmDuelist ? (
            <div className="py-6 text-center">
              <p className="text-lg font-semibold">¡Vas al duelo!</p>
              <p className="mt-1 text-sm text-[var(--hh-muted)]">
                La mesa está apostando… preparate para responder primero.
              </p>
              <div className="mt-6 flex items-center justify-center gap-6">
                <DuelistBadge member={byId.get(d1 ?? "")} highlight={d1 === myId} />
                <span className="hh-font-display text-2xl text-[var(--hh-warm)]">
                  VS
                </span>
                <DuelistBadge member={byId.get(d2 ?? "")} highlight={d2 === myId} />
              </div>
            </div>
          ) : (
            <BetPanel
              key={party.pairIndex}
              party={party}
              byId={byId}
              myId={myId}
              onBet={onBet}
            />
          )}
          <p className="mt-4 text-center text-xs text-[var(--hh-muted)]">
            {party.betPlacedIds.length} apuesta
            {party.betPlacedIds.length === 1 ? "" : "s"} sellada
            {party.betPlacedIds.length === 1 ? "" : "s"}
          </p>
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
                sub={party.answeredIds.includes(id) ? "respondió" : "pensando…"}
              />
            ))}
          </div>
          <RaceQuestion
            key={party.question.id}
            party={party}
            isDuelist={iAmDuelist}
            onAnswer={onAnswer}
          />
          {!iAmDuelist && (
            <p className="mt-4 text-center text-sm text-[var(--hh-muted)]">
              El primero en acertar gana el duelo.
            </p>
          )}
        </div>
      )}

      {party.phase === "reveal" && party.lastResult && (
        <div className="py-6 text-center">
          {party.lastResult.winnerId ? (
            <>
              <p className="text-xs uppercase tracking-[0.3em] text-[var(--hh-muted)]">
                Ganador del duelo
              </p>
              <div className="hh-anim-seat-pop mt-4 flex justify-center">
                <DuelistBadge
                  member={byId.get(party.lastResult.winnerId)}
                  size={80}
                  highlight
                  sub="+150 pts"
                />
              </div>
              {party.lastResult.correctBetIds.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs text-[var(--hh-muted)]">
                    Apuestas acertadas (+50)
                  </p>
                  <div className="mt-2 flex flex-wrap justify-center gap-2">
                    {party.lastResult.correctBetIds.map((id) => (
                      <span
                        key={id}
                        className="rounded-full bg-[rgba(240,177,42,0.15)] px-3 py-1 text-sm text-[var(--hh-warm)]"
                      >
                        {byId.get(id)?.nick ?? "?"}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="hh-font-display text-2xl">Nadie acertó 😬</p>
              <p className="mt-2 text-sm text-[var(--hh-muted)]">
                Sin ganador ni puntos en este duelo.
              </p>
            </>
          )}
        </div>
      )}

      {party.phase === "podium" && (
        <PodiumList members={members} scores={party.scores} />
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
