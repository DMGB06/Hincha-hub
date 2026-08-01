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

const BLOCK_COLORS = ["#e0995e", "#a9713f", "#e0995e", "#a9713f", "#e0995e", "#a9713f"];

/**
 * Torre SVG sobre el paño: se inclina proporcional a la inestabilidad
 * (solo transform, GPU) y cae con animación cuando llega al límite.
 */
function TorreSvg({
  instability,
  limit,
  fell,
}: {
  instability: number;
  limit: number;
  fell: boolean;
}) {
  const ratio = Math.min(1, instability / limit);
  const tilt = fell ? 0 : ratio * 16;
  return (
    <svg viewBox="0 0 120 160" className="mx-auto h-44 w-36" aria-hidden>
      {/* paño de la mesa */}
      <ellipse cx="60" cy="150" rx="52" ry="9" fill="#14532d" />
      <ellipse cx="60" cy="148" rx="46" ry="7" fill="#166534" />
      <g
        className={fell ? "hh-anim-torre-fall" : "hh-torre-group"}
        style={
          fell
            ? undefined
            : { transform: `rotate(${tilt}deg)` }
        }
      >
        {BLOCK_COLORS.map((color, i) => {
          // A más inestabilidad, los bloques se desalinean (estilo jenga).
          const jitter = Math.sin(i * 2.4 + instability * 1.3) * ratio * 7;
          const y = 128 - i * 19;
          return (
            <g key={i}>
              <rect
                x={38 + jitter}
                y={y}
                width="44"
                height="17"
                rx="3"
                fill={color}
                stroke="rgba(0,0,0,0.35)"
                strokeWidth="1.2"
              />
              <rect
                x={42 + jitter}
                y={y + 3}
                width="36"
                height="4"
                rx="2"
                fill="rgba(255,255,255,0.16)"
              />
            </g>
          );
        })}
        {/* pelota arriba de la torre */}
        <circle
          cx={60 + Math.sin(instability * 1.3) * ratio * 7}
          cy="8"
          r="7"
          fill="#f5f5f4"
          stroke="rgba(0,0,0,0.4)"
          strokeWidth="1.2"
        />
      </g>
    </svg>
  );
}

/** Medidor de estabilidad: un punto por error posible. */
function StabilityMeter({
  instability,
  limit,
}: {
  instability: number;
  limit: number;
}) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {Array.from({ length: limit }, (_, i) => (
        <span
          key={i}
          className={`h-2.5 w-2.5 rounded-full ${
            i < instability ? "bg-red-500" : "bg-[var(--hh-surface)]"
          }`}
        />
      ))}
      <span className="ml-2 text-xs text-[var(--hh-muted)]">
        {instability}/{limit} fallos
      </span>
    </div>
  );
}

/**
 * Torre de Presión: turnos rotativos, una pregunta por turno; cada error
 * inclina la torre compartida y el que la tira paga la prenda.
 */
export function MesaPartyTorre({
  party,
  members,
  myId,
  now,
  onAnswer,
  onConfirmPrenda,
}: Props) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const torre = party.torre;
  const turnId = party.duelists[0] ?? null;
  const turnMember = turnId ? byId.get(turnId) : undefined;
  const myTurn = turnId === myId;
  const fell = torre?.fellBy != null;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--hh-warm)]">
            Torre de Presión
          </p>
          <p className="hh-font-display text-xl">
            {party.phase === "prenda"
              ? "Prenda del Hincha"
              : party.phase === "podium"
                ? "Podio final"
                : `Turno ${torre?.turnNumber ?? 1}`}
          </p>
        </div>
        <TimerChip endsAt={party.endsAt} now={now} />
      </div>

      {torre && party.phase !== "podium" && party.phase !== "prenda" && (
        <div className="mb-4">
          <TorreSvg
            instability={torre.instability}
            limit={torre.limit}
            fell={fell && party.phase === "reveal"}
          />
          <StabilityMeter instability={torre.instability} limit={torre.limit} />
        </div>
      )}

      {party.phase === "intro" && (
        <div className="hh-anim-seat-pop flex flex-col items-center py-4">
          <DuelistBadge
            member={turnMember}
            highlight
            sub={myTurn ? "¡te toca!" : "en el banquillo caliente"}
          />
          <p className="mt-3 text-sm text-[var(--hh-muted)]">
            {myTurn
              ? "Respondé bien o la torre se inclina…"
              : `${turnMember?.nick ?? "?"} juega este turno.`}
          </p>
        </div>
      )}

      {party.phase === "question" && party.question && (
        <div>
          <div className="mb-4 flex justify-center">
            <DuelistBadge
              member={turnMember}
              size={40}
              highlight
              sub={
                party.answeredIds.length > 0 ? "respondió" : "pensando…"
              }
            />
          </div>
          <RaceQuestion
            key={party.question.id}
            party={party}
            isDuelist={myTurn}
            onAnswer={onAnswer}
          />
          {!myTurn && (
            <p className="mt-4 text-center text-sm text-[var(--hh-muted)]">
              Si falla o se queda sin tiempo, la torre se inclina.
            </p>
          )}
        </div>
      )}

      {party.phase === "reveal" && (
        <div className="py-2 text-center">
          {fell ? (
            <>
              <p className="hh-font-display text-2xl text-red-400">
                ¡{byId.get(torre!.fellBy!)?.nick ?? "?"} tiró la torre! 💥
              </p>
              <p className="mt-2 text-sm text-[var(--hh-muted)]">
                Queda último y paga el castigo (−50).
              </p>
            </>
          ) : party.lastResult?.winnerId ? (
            <>
              <p className="hh-font-display text-2xl text-[var(--hh-warm)]">
                ¡La torre aguanta! +100
              </p>
              <p className="mt-2 text-sm text-[var(--hh-muted)]">
                {byId.get(party.lastResult.winnerId)?.nick ?? "?"} acertó.
              </p>
            </>
          ) : (
            <>
              <p className="hh-font-display text-2xl">¡Uy! Se inclina… 😬</p>
              <p className="mt-2 text-sm text-[var(--hh-muted)]">
                Fallo acumulado: la torre está cada vez peor.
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
