"use client";

import { useState } from "react";
import { AvatarThumb } from "@/components/avatar/AvatarThumb";
import type { AvatarLook } from "@/domain/avatar";

/** Proyección pública del estado party (espejo de publicPartyState). */
export type PublicPartyState = {
  kind: string;
  phase:
    | "intro"
    | "bet"
    | "question"
    | "acting"
    | "reveal"
    | "podium"
    | "prenda";
  endsAt: number;
  duelists: string[];
  pairIndex: number;
  pairsTotal: number;
  question: { id: string; prompt: string; choices: string[] } | null;
  answeredIds: string[];
  betPlacedIds: string[];
  lastResult: { winnerId: string | null; correctBetIds: string[] } | null;
  scores: Record<string, number>;
  torre: {
    instability: number;
    limit: number;
    fellBy: string | null;
    turnNumber: number;
    turnsTotal: number;
  } | null;
  hinchada: {
    local: string[];
    visitante: string[];
    teamScores: { local: number; visitante: number };
    postaIndex: number;
    postasTotal: number;
    overtime: boolean;
  } | null;
  festejo: {
    actorId: string | null;
    actorIndex: number;
    actorsTotal: number;
    options: string[];
    votedIds: string[];
    consigna: string | null;
    correctIndex?: number | null;
  } | null;
  prenda: {
    targetId: string;
    confirmIds: string[];
    texto: string;
    tipo: string;
  } | null;
};

export type MemberInfo = {
  id: string;
  nick: string;
  avatarLook?: AvatarLook | null;
};

export function DuelistBadge({
  member,
  size = 64,
  highlight = false,
  sub,
}: {
  member: MemberInfo | undefined;
  size?: number;
  highlight?: boolean;
  sub?: string;
}) {
  if (!member) return null;
  return (
    <div className="flex flex-col items-center">
      <div
        className={`rounded-full border-2 p-1 ${
          highlight
            ? "border-[var(--hh-warm)] shadow-[0_0_24px_rgba(240,177,42,0.35)]"
            : "border-[var(--hh-line)]"
        } bg-[var(--hh-surface)]`}
      >
        <AvatarThumb
          look={member.avatarLook}
          size={size}
          label={`Avatar de ${member.nick}`}
          className="overflow-hidden rounded-full bg-[var(--hh-elev)]"
        />
      </div>
      <span className="mt-1.5 max-w-[96px] truncate text-sm font-semibold">
        {member.nick}
      </span>
      {sub && <span className="text-xs text-[var(--hh-muted)]">{sub}</span>}
    </div>
  );
}

export function TimerChip({ endsAt, now }: { endsAt: number; now: number }) {
  const s = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return (
    <span className="rounded-full bg-[var(--hh-surface)] px-3 py-1 font-mono text-sm tabular-nums">
      {s}s
    </span>
  );
}

export function ScoreStrip({
  members,
  scores,
}: {
  members: MemberInfo[];
  scores: Record<string, number>;
}) {
  const ranked = [...members].sort(
    (a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0),
  );
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      {ranked.map((m) => (
        <span
          key={m.id}
          className="rounded-full bg-[var(--hh-surface)] px-3 py-1 text-xs"
        >
          {m.nick} · <b>{scores[m.id] ?? 0}</b>
        </span>
      ))}
    </div>
  );
}

/** Pregunta de la carrera: cada elegible responde una sola vez, en vivo. */
export function RaceQuestion({
  party,
  isDuelist,
  onAnswer,
}: {
  party: PublicPartyState;
  isDuelist: boolean;
  onAnswer: (itemId: string, choiceIndex: number) => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const question = party.question;
  if (!question) return null;
  const iAnswered = picked !== null;

  return (
    <div>
      <p className="text-center text-lg font-semibold">{question.prompt}</p>
      {isDuelist ? (
        <div className="mt-5 grid gap-2.5">
          {question.choices.map((choice, i) => (
            <button
              key={choice}
              type="button"
              disabled={iAnswered}
              className={`rounded-xl px-4 py-3.5 text-left text-[15px] font-medium transition ${
                picked === i
                  ? "bg-[var(--hh-warm)] text-black"
                  : "bg-[var(--hh-surface)] disabled:opacity-40"
              }`}
              onClick={() => {
                setPicked(i);
                onAnswer(question.id, i);
              }}
            >
              {choice}
            </button>
          ))}
          {iAnswered && (
            <p className="text-center text-sm text-[var(--hh-muted)]">
              Respuesta enviada…
            </p>
          )}
        </div>
      ) : (
        <div className="mt-5 grid gap-2">
          {question.choices.map((choice) => (
            <div
              key={choice}
              className="rounded-xl bg-[var(--hh-surface)] px-4 py-3 text-[15px] opacity-70"
            >
              {choice}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const TIPO_LABEL: Record<string, string> = {
  verbal: "de palabra",
  actuada: "actuada",
  vocal: "a puro canto",
};

/** Prenda del Hincha: ruleta cosmética + confirmación de la mesa. */
export function PrendaPanel({
  prenda,
  byId,
  myId,
  onConfirm,
}: {
  prenda: NonNullable<PublicPartyState["prenda"]>;
  byId: Map<string, MemberInfo>;
  myId: string;
  onConfirm: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const target = byId.get(prenda.targetId);
  const iAmTarget = prenda.targetId === myId;
  const iConfirmed = confirmed || prenda.confirmIds.includes(myId);

  return (
    <div className="py-4 text-center">
      <div className="mt-1 flex justify-center">
        <DuelistBadge
          member={target}
          size={64}
          highlight
          sub={iAmTarget ? "¡te tocó!" : "último puesto"}
        />
      </div>
      <div
        className="hh-anim-prenda-spin mx-auto mt-5 max-w-sm rounded-2xl border-2 border-[var(--hh-warm)] bg-[var(--hh-surface)] px-5 py-6"
        style={{ perspective: "600px" }}
      >
        <p className="text-[10px] uppercase tracking-[0.25em] text-[var(--hh-muted)]">
          Prenda {TIPO_LABEL[prenda.tipo] ?? ""}
        </p>
        <p className="hh-anim-prenda-text mt-2 text-lg font-semibold">
          {prenda.texto}
        </p>
      </div>
      {iAmTarget ? (
        <p className="mt-5 text-sm text-[var(--hh-muted)]">
          Cumplila y que la mesa lo confirme para cerrar la partida.
        </p>
      ) : (
        <button
          type="button"
          className="hh-btn-primary mt-5"
          disabled={iConfirmed}
          onClick={() => {
            setConfirmed(true);
            onConfirm();
          }}
        >
          {iConfirmed ? "Confirmada ✔" : "✔ La cumplió"}
        </button>
      )}
      <p className="mt-3 text-xs text-[var(--hh-muted)]">
        {prenda.confirmIds.length} confirmación
        {prenda.confirmIds.length === 1 ? "" : "es"}
      </p>
    </div>
  );
}

/** Podio final compartido por todos los juegos party. */
export function PodiumList({
  members,
  scores,
}: {
  members: MemberInfo[];
  scores: Record<string, number>;
}) {
  return (
    <div className="py-4">
      <p className="text-center text-xs uppercase tracking-[0.3em] text-[var(--hh-muted)]">
        Podio final
      </p>
      <ul className="mt-4 space-y-2">
        {[...members]
          .sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0))
          .map((m, i) => (
            <li
              key={m.id}
              className={`flex items-center justify-between rounded-xl px-4 py-3 ${
                i === 0 ? "bg-[rgba(240,177,42,0.15)]" : "bg-[var(--hh-surface)]"
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="text-lg">
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                </span>
                <AvatarThumb
                  look={m.avatarLook}
                  size={32}
                  label={`Avatar de ${m.nick}`}
                  className="overflow-hidden rounded-full bg-[var(--hh-elev)]"
                />
                <span className="font-medium">{m.nick}</span>
              </span>
              <span className="font-mono tabular-nums">
                {scores[m.id] ?? 0} pts
              </span>
            </li>
          ))}
      </ul>
      <p className="mt-4 text-center text-xs text-[var(--hh-muted)]">
        Volviendo al lobby…
      </p>
    </div>
  );
}
