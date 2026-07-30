"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PartySocket from "partysocket";
import { REACTION_IDS, type MesaGameSlug } from "@/domain/mesa/phases";

type PublicMember = {
  id: string;
  nick: string;
  ready: boolean;
  connected: boolean;
  totalScore: number;
  isHost: boolean;
};

type PublicState = {
  roomId: string;
  code: string;
  phase: string;
  hostMemberId: string | null;
  selectedGame: MesaGameSlug | null;
  countdownEndsAt: number | null;
  resultsEndsAt: number | null;
  members: PublicMember[];
  lastResults: Array<{
    memberId: string;
    placement: number;
    points: number;
    rawScore: number;
  }>;
  round: {
    index: number;
    gameSlug: MesaGameSlug;
    endsAt: number;
    startedAt: number;
    items: unknown[];
    answeredMemberIds: string[];
  } | null;
  closedAt: number | null;
};

const REACTION_EMOJI: Record<string, string> = {
  fire: "🔥",
  laugh: "😂",
  clap: "👏",
  shock: "😱",
  ball: "⚽",
  skull: "💀",
};

type Props = {
  code: string;
  memberId: string;
  roomToken: string;
  partyHost: string;
};

export function MesaRoom({ code, memberId, roomToken, partyHost }: Props) {
  const router = useRouter();
  const [state, setState] = useState<PublicState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connectKey, setConnectKey] = useState(0);
  const [reactions, setReactions] = useState<
    Array<{ id: string; memberId: string; reaction: string }>
  >([]);
  const [answerDraft, setAnswerDraft] = useState("");
  const [triviaAnswers, setTriviaAnswers] = useState<Record<string, number>>(
    {},
  );
  const [eitherAnswers, setEitherAnswers] = useState<
    Record<string, "A" | "B">
  >({});
  const [now, setNow] = useState(() => Date.now());
  const socketRef = useRef<PartySocket | null>(null);

  const needsClock =
    state?.phase === "countdown" || state?.phase === "playing";

  useEffect(() => {
    if (!needsClock) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [needsClock]);

  useEffect(() => {
    const host = partyHost.includes("://")
      ? partyHost
      : `http://${partyHost}`;
    const ws = new PartySocket({
      host,
      room: code,
      query: { token: roomToken },
    });
    socketRef.current = ws;
    setError(null);

    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data)) as {
        type: string;
        data?: PublicState;
        error?: { message: string };
      };
      if (msg.type === "room:state" && msg.data) {
        setState(msg.data);
        setError(null);
      } else if (msg.type === "lobby:react") {
        const data = msg.data as unknown as {
          memberId: string;
          reaction: string;
          at: number;
        };
        setReactions((prev) =>
          [
            {
              id: `${data.at}-${data.memberId}`,
              memberId: data.memberId,
              reaction: data.reaction,
            },
            ...prev,
          ].slice(0, 8),
        );
      } else if (msg.type === "error") {
        setError(msg.error?.message ?? "Error de mesa");
      }
    });
    ws.addEventListener("error", () => {
      setError(
        "No se pudo conectar a la mesa. ¿Está corriendo PartyKit (npm run party:dev o npm run dev:mesa)?",
      );
    });

    return () => {
      socketRef.current = null;
      ws.close();
    };
  }, [code, partyHost, roomToken, connectKey]);

  const me = state?.members.find((m) => m.id === memberId);
  const isHost = me?.isHost ?? false;

  const send = useCallback((payload: Record<string, unknown>) => {
    socketRef.current?.send(JSON.stringify(payload));
  }, []);

  const remainingMs = useMemo(() => {
    if (!state?.round) return 0;
    if (state.phase === "countdown" && state.countdownEndsAt) {
      return Math.max(0, state.countdownEndsAt - now);
    }
    if (state.phase === "playing") {
      return Math.max(0, state.round.endsAt - now);
    }
    return 0;
  }, [state, now]);

  const submitRound = () => {
    if (!state?.round) return;
    const game = state.round.gameSlug;
    if (game === "trivia_speed") {
      send({
        type: "round.answer",
        answers: Object.entries(triviaAnswers).map(([itemId, choiceIndex]) => ({
          itemId,
          choiceIndex,
        })),
      });
    } else if (game === "either_or") {
      send({
        type: "round.answer",
        answers: Object.entries(eitherAnswers).map(([itemId, choice]) => ({
          itemId,
          choice,
        })),
      });
    } else {
      const item = state.round.items[0] as { id: string };
      send({
        type: "round.answer",
        answerText: answerDraft,
        answers: [{ itemId: item.id, answerText: answerDraft }],
      });
    }
  };

  if (!state) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
        <p className="text-[var(--hh-muted)]">Conectando a {code}…</p>
        {error && (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg bg-[var(--hh-surface)] px-3 py-2 text-sm text-[var(--hh-danger)]">
              {error}
            </p>
            <button
              type="button"
              className="hh-btn-primary w-full"
              onClick={() => {
                setError(null);
                setConnectKey((k) => k + 1);
              }}
            >
              Reintentar
            </button>
            <Link
              href="/"
              className="block text-center text-sm text-[var(--hh-muted)] underline"
            >
              Volver al inicio
            </Link>
          </div>
        )}
      </main>
    );
  }

  if (state.phase === "finished") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
        <h1 className="hh-font-display text-3xl">Mesa cerrada</h1>
        <button
          type="button"
          className="hh-btn-primary mt-8"
          onClick={() => router.push("/")}
        >
          Volver al inicio
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-[var(--hh-muted)]">Mesa</p>
          <h1 className="hh-font-display text-2xl tracking-wide">{state.code}</h1>
        </div>
        <button
          type="button"
          className="text-sm text-[var(--hh-muted)] underline"
          onClick={() => {
            send({ type: "member.leave" });
            router.push("/");
          }}
        >
          Salir
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-[var(--hh-surface)] px-3 py-2 text-sm text-[var(--hh-danger)]">
          {error}
        </p>
      )}

      {state.phase === "lobby" && (
        <>
          <ul className="space-y-2">
            {state.members.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between rounded-xl bg-[var(--hh-surface)] px-4 py-3"
              >
                <span>
                  {m.nick}
                  {m.isHost ? " · host" : ""}
                  {!m.connected ? " · offline" : ""}
                </span>
                <span className="text-sm text-[var(--hh-muted)]">
                  {m.ready ? "Listo" : "…"} · {m.totalScore} pts
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-2">
            {REACTION_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className="rounded-full bg-[var(--hh-surface)] px-3 py-2 text-lg"
                onClick={() => send({ type: "lobby.react", reaction: id })}
              >
                {REACTION_EMOJI[id]}
              </button>
            ))}
          </div>
          {reactions.length > 0 && (
            <p className="mt-3 text-sm text-[var(--hh-muted)]">
              {reactions
                .map((r) => {
                  const nick =
                    state.members.find((m) => m.id === r.memberId)?.nick ?? "?";
                  return `${nick} ${REACTION_EMOJI[r.reaction] ?? r.reaction}`;
                })
                .join(" · ")}
            </p>
          )}

          <button
            type="button"
            className="hh-btn-secondary mt-6"
            onClick={() => send({ type: "member.ready", ready: !me?.ready })}
          >
            {me?.ready ? "Cancelar listo" : "Estoy listo"}
          </button>

          {isHost && (
            <div className="mt-8 space-y-3">
              <p className="text-sm text-[var(--hh-muted)]">Elegí juego e iniciá</p>
              {(
                [
                  ["trivia_speed", "Trivia Speed"],
                  ["either_or", "Este o Aquel"],
                  ["club_dna", "Club DNA"],
                ] as const
              ).map(([slug, label]) => (
                <button
                  key={slug}
                  type="button"
                  className="hh-btn-primary w-full"
                  onClick={() => {
                    send({ type: "room.start", gameSlug: slug });
                    setTriviaAnswers({});
                    setEitherAnswers({});
                    setAnswerDraft("");
                  }}
                >
                  Empezar {label}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {(state.phase === "countdown" || state.phase === "playing") &&
        state.round && (
          <div>
            <p className="hh-font-display text-4xl tabular-nums">
              {Math.ceil(remainingMs / 1000)}s
            </p>
            <p className="mt-2 text-[var(--hh-muted)]">
              Ronda {state.round.index} · {state.round.gameSlug}
            </p>
            {state.phase === "playing" && (
              <div className="mt-6 space-y-4">
                {state.round.gameSlug === "trivia_speed" &&
                  (
                    state.round.items as Array<{
                      id: string;
                      prompt: string;
                      choices: string[];
                    }>
                  ).map((item) => (
                    <div key={item.id}>
                      <p className="mb-2 font-medium">{item.prompt}</p>
                      <div className="grid gap-2">
                        {item.choices.map((c, i) => (
                          <button
                            key={c}
                            type="button"
                            className={`rounded-xl px-4 py-3 text-left ${
                              triviaAnswers[item.id] === i
                                ? "bg-white text-black"
                                : "bg-[var(--hh-surface)]"
                            }`}
                            onClick={() =>
                              setTriviaAnswers((prev) => ({
                                ...prev,
                                [item.id]: i,
                              }))
                            }
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                {state.round.gameSlug === "either_or" &&
                  (
                    state.round.items as Array<{
                      id: string;
                      prompt: string;
                      optionA: string;
                      optionB: string;
                    }>
                  ).map((item) => (
                    <div key={item.id}>
                      <p className="mb-2 font-medium">{item.prompt}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(["A", "B"] as const).map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            className={`rounded-xl px-4 py-3 ${
                              eitherAnswers[item.id] === choice
                                ? "bg-white text-black"
                                : "bg-[var(--hh-surface)]"
                            }`}
                            onClick={() =>
                              setEitherAnswers((prev) => ({
                                ...prev,
                                [item.id]: choice,
                              }))
                            }
                          >
                            {choice === "A" ? item.optionA : item.optionB}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                {state.round.gameSlug === "club_dna" &&
                  (
                    state.round.items as Array<{
                      id: string;
                      names: string[];
                      puzzleType: string;
                    }>
                  ).map((item) => (
                    <div key={item.id}>
                      <p className="mb-2 text-sm text-[var(--hh-muted)]">
                        {item.puzzleType === "who_out"
                          ? "¿Quién sobra?"
                          : "¿Qué los une?"}
                      </p>
                      <ul className="mb-4 space-y-1">
                        {item.names.map((n) => (
                          <li
                            key={n}
                            className="rounded-lg bg-[var(--hh-surface)] px-3 py-2"
                          >
                            {n}
                          </li>
                        ))}
                      </ul>
                      <input
                        className="hh-input w-full"
                        value={answerDraft}
                        onChange={(e) => setAnswerDraft(e.target.value)}
                        placeholder="Tu respuesta"
                      />
                    </div>
                  ))}
                <button
                  type="button"
                  className="hh-btn-primary mt-4 w-full"
                  disabled={state.round.answeredMemberIds.includes(memberId)}
                  onClick={submitRound}
                >
                  {state.round.answeredMemberIds.includes(memberId)
                    ? "Enviado"
                    : "Enviar respuestas"}
                </button>
              </div>
            )}
          </div>
        )}

      {state.phase === "round_results" && (
        <div>
          <h2 className="hh-font-display text-2xl">Resultados</h2>
          <ul className="mt-4 space-y-2">
            {state.lastResults.map((r) => {
              const nick =
                state.members.find((m) => m.id === r.memberId)?.nick ??
                r.memberId;
              return (
                <li
                  key={r.memberId}
                  className="flex justify-between rounded-xl bg-[var(--hh-surface)] px-4 py-3"
                >
                  <span>
                    #{r.placement} {nick}
                  </span>
                  <span>
                    +{r.points} · raw {r.rawScore}
                  </span>
                </li>
              );
            })}
          </ul>
          <ul className="mt-6 space-y-1 text-sm text-[var(--hh-muted)]">
            {state.members.map((m) => (
              <li key={m.id}>
                {m.nick}: {m.totalScore} pts
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
