"use client";

import { useState } from "react";
import {
  DuelistBadge,
  PodiumList,
  PrendaPanel,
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
  /** Consigna secreta recibida por player:private (solo el actor). */
  myConsigna: string | null;
  onVote: (optionIndex: number) => void;
  onConfirmPrenda: () => void;
};

function VotePanel({
  party,
  myId,
  onVote,
}: {
  party: PublicPartyState;
  myId: string;
  onVote: (optionIndex: number) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const options = party.festejo?.options ?? [];
  const iVoted =
    picked !== null || (party.festejo?.votedIds.includes(myId) ?? false);

  return (
    <div>
      <p className="text-center text-lg font-semibold">
        ¿Qué está festejando?
      </p>
      <div className="mt-4 grid gap-2.5">
        {options.map((opt, i) => (
          <button
            key={`${i}-${opt}`}
            type="button"
            disabled={iVoted}
            className={`rounded-xl px-4 py-3.5 text-left text-[15px] font-medium transition ${
              picked === i
                ? "bg-[var(--hh-warm)] text-black"
                : "bg-[var(--hh-surface)] disabled:opacity-40"
            }`}
            onClick={() => {
              setPicked(i);
              onVote(i);
            }}
          >
            {opt}
          </button>
        ))}
      </div>
      {iVoted && (
        <p className="mt-3 text-center text-sm text-[var(--hh-muted)]">
          Voto sellado. Esperando al resto de la mesa…
        </p>
      )}
    </div>
  );
}

/**
 * Festejo Relámpago: un actor recibe consigna secreta y actúa; el resto
 * adivina entre 4 opciones. La consigna real no viaja en room:state hasta
 * el reveal.
 */
export function MesaPartyFestejo({
  party,
  members,
  myId,
  now,
  myConsigna,
  onVote,
  onConfirmPrenda,
}: Props) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const f = party.festejo;
  const actorId = f?.actorId ?? null;
  const actor = actorId ? byId.get(actorId) : undefined;
  const iAmActor = actorId === myId;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--hh-warm)]">
            Festejo Relámpago
          </p>
          <p className="hh-font-display text-xl">
            {party.phase === "prenda"
              ? "Prenda del Hincha"
              : party.phase === "podium"
                ? "Podio final"
                : `Actor ${(f?.actorIndex ?? 0) + 1} de ${f?.actorsTotal ?? 1}`}
          </p>
        </div>
        <TimerChip endsAt={party.endsAt} now={now} />
      </div>

      {party.phase === "intro" && (
        <div className="hh-anim-seat-pop flex flex-col items-center py-6">
          <DuelistBadge
            member={actor}
            highlight
            sub={iAmActor ? "¡te toca actuar!" : "al escenario"}
          />
          <p className="mt-4 text-sm text-[var(--hh-muted)]">
            {iAmActor
              ? "En un momento vas a recibir tu consigna secreta…"
              : `${actor?.nick ?? "?"} va a festejar. Prestá atención.`}
          </p>
        </div>
      )}

      {party.phase === "acting" && (
        <div>
          <div className="mb-4 flex justify-center">
            <DuelistBadge member={actor} size={56} highlight />
          </div>
          {iAmActor ? (
            <div className="rounded-2xl border-2 border-[var(--hh-warm)] bg-[var(--hh-surface)] px-5 py-6 text-center">
              <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--hh-muted)]">
                Tu consigna secreta
              </p>
              <p className="hh-font-display mt-3 text-2xl">
                {myConsigna ?? "…"}
              </p>
              <p className="mt-4 text-sm text-[var(--hh-muted)]">
                Actuala. La mesa tiene que adivinar qué estás festejando.
              </p>
            </div>
          ) : (
            <VotePanel
              key={f?.actorIndex ?? 0}
              party={party}
              myId={myId}
              onVote={onVote}
            />
          )}
          <p className="mt-4 text-center text-xs text-[var(--hh-muted)]">
            {f?.votedIds.length ?? 0} voto
            {(f?.votedIds.length ?? 0) === 1 ? "" : "s"}
          </p>
        </div>
      )}

      {party.phase === "reveal" && f && (
        <div className="py-4 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--hh-muted)]">
            La consigna era
          </p>
          <p className="hh-anim-seat-pop hh-font-display mt-3 text-xl">
            {f.consigna}
          </p>
          {(party.lastResult?.correctBetIds.length ?? 0) > 0 ? (
            <div className="mt-5">
              <p className="text-xs text-[var(--hh-muted)]">
                Adivinaron (+100)
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {party.lastResult!.correctBetIds.map((id) => (
                  <span
                    key={id}
                    className="rounded-full bg-[rgba(240,177,42,0.15)] px-3 py-1 text-sm text-[var(--hh-warm)]"
                  >
                    {byId.get(id)?.nick ?? "?"}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[var(--hh-muted)]">
              Nadie adivinó esta vez.
            </p>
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
