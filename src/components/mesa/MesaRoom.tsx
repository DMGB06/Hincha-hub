"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PartySocket from "partysocket";
import { REACTION_IDS, type MesaGameSlug } from "@/domain/mesa/phases";
import {
  ROLE_REVEAL_MS,
  type ClueChannel,
  type HintMode,
} from "@/domain/mesa/impostor-config";
import { ImpostorLobbyConfig } from "@/components/mesa/ImpostorLobbyConfig";
import { ImpostorRoleReveal } from "@/components/mesa/ImpostorRoleReveal";
import { ImpostorClueTurns } from "@/components/mesa/ImpostorClueTurns";
import { ImpostorDiscussion } from "@/components/mesa/ImpostorDiscussion";
import { ImpostorBallot } from "@/components/mesa/ImpostorBallot";
import { ImpostorEjectReveal } from "@/components/mesa/ImpostorEjectReveal";
import { ImpostorFinalGuess } from "@/components/mesa/ImpostorFinalGuess";
import { ImpostorFinish } from "@/components/mesa/ImpostorFinish";
import { MesaTable } from "@/components/mesa/MesaTable";
import { SkeletonMesaTable } from "@/components/ui/SkeletonMesaTable";
import { MesaGamePicker } from "@/components/mesa/MesaGamePicker";
import {
  MesaPartyDuelo,
  type PublicPartyState,
} from "@/components/mesa/MesaPartyDuelo";
import { MesaPartyTorre } from "@/components/mesa/MesaPartyTorre";
import { MesaPartyHinchada } from "@/components/mesa/MesaPartyHinchada";
import { MesaPartyFestejo } from "@/components/mesa/MesaPartyFestejo";
import type { AvatarLook } from "@/domain/avatar";

type PublicMember = {
  id: string;
  nick: string;
  ready: boolean;
  connected: boolean;
  totalScore: number;
  isHost: boolean;
  alive?: boolean;
  isGhost?: boolean;
  role?: "impostor" | "crew";
  avatarLook?: AvatarLook | null;
};

type PublicState = {
  roomId: string;
  code: string;
  phase: string;
  mode: "classic" | "impostor";
  impostorConfig: {
    clueChannel: ClueChannel;
    hintMode: HintMode;
    discussionMs: number;
    votingMs: number;
    clueTurnMs: number;
    roleRevealMs: number;
    finalGuessMs: number;
  } | null;
  hostMemberId: string | null;
  maxPlayers: number;
  selectedGame: MesaGameSlug | null;
  countdownEndsAt: number | null;
  resultsEndsAt: number | null;
  roleRevealEndsAt: number | null;
  clueTurnEndsAt: number | null;
  discussionEndsAt: number | null;
  votingEndsAt: number | null;
  voteResultsEndsAt: number | null;
  finalGuessEndsAt: number | null;
  members: PublicMember[];
  lastResults: Array<{
    memberId: string;
    placement: number;
    points: number;
    rawScore: number;
  }>;
  lastVoteResult: {
    ejectedMemberId: string | null;
    ejectedNick: string | null;
    ejectedWasImpostor: boolean | null;
    reason: string;
  } | null;
  factionWinner: "crew" | "impostor" | null;
  currentTurnMemberId: string | null;
  turnOrder: string[];
  clues: Array<{
    memberId: string;
    text: string | null;
    spoken: boolean;
    at: number;
    round: number;
  }>;
  clueRound: number;
  secretWord: string | null;
  secretCategory: string | null;
  finalGuess: string | null;
  voteOptions: string[];
  votedMemberIds: string[];
  roundIndex: number;
  round: {
    index: number;
    gameSlug: MesaGameSlug;
    endsAt: number;
    startedAt: number;
    items: unknown[];
    answeredMemberIds: string[];
  } | null;
  party: PublicPartyState | null;
  prendaEnabled: boolean;
  closedAt: number | null;
};

const MESA_WS_MAX_RETRIES = 8;

const REACTION_EMOJI: Record<string, string> = {
  fire: "🔥",
  laugh: "😂",
  clap: "👏",
  shock: "😱",
  ball: "⚽",
  skull: "💀",
};

const REACTION_LABEL: Record<string, string> = {
  fire: "Fuego",
  laugh: "Risa",
  clap: "Aplauso",
  shock: "Sorpresa",
  ball: "Pelota",
  skull: "Calavera",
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
  const [reconnectExhausted, setReconnectExhausted] = useState(false);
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
  const [myRole, setMyRole] = useState<"impostor" | "crew" | null>(null);
  const [myWord, setMyWord] = useState<string | undefined>();
  const [myCategory, setMyCategory] = useState<string | null | undefined>();
  const [myFestejoConsigna, setMyFestejoConsigna] = useState<string | null>(
    null,
  );
  const [showRoleReveal, setShowRoleReveal] = useState(false);
  const [clueChannel, setClueChannel] = useState<ClueChannel>("spoken");
  const [hintMode, setHintMode] = useState<HintMode>("categoria");
  const [now, setNow] = useState(() => Date.now());
  const socketRef = useRef<PartySocket | null>(null);
  const roleRevealShown = useRef(false);

  const needsClock =
    state?.phase === "countdown" ||
    state?.phase === "playing" ||
    state?.phase === "party" ||
    state?.phase === "role_reveal" ||
    state?.phase === "clue_turns" ||
    state?.phase === "discussion" ||
    state?.phase === "voting" ||
    state?.phase === "vote_results" ||
    state?.phase === "final_guess";

  useEffect(() => {
    if (!needsClock) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [needsClock]);

  useEffect(() => {
    if (state?.impostorConfig) {
      setClueChannel(state.impostorConfig.clueChannel);
      setHintMode(state.impostorConfig.hintMode ?? "categoria");
    }
  }, [state?.impostorConfig]);

  useEffect(() => {
    const host = partyHost.includes("://")
      ? partyHost
      : `http://${partyHost}`;
    const localParty =
      partyHost.includes("127.0.0.1") ||
      partyHost.includes("localhost");
    const ws = new PartySocket({
      host,
      room: code,
      query: { token: roomToken },
      maxRetries: MESA_WS_MAX_RETRIES,
    });
    socketRef.current = ws;
    setError(null);
    setReconnectExhausted(false);

    ws.addEventListener("open", () => {
      setError(null);
      setReconnectExhausted(false);
    });
    ws.addEventListener("message", (event) => {
      let msg: {
        type: string;
        data?: PublicState & {
          myRole?: "impostor" | "crew";
          word?: string;
          category?: string | null;
          festejoConsigna?: string;
        };
        error?: { code?: string; message: string };
      };
      try {
        msg = JSON.parse(String(event.data));
      } catch (e) {
        console.error("[hh] mesa: mensaje WS no es JSON válido", e);
        return;
      }
      if (msg.type === "room:state" && msg.data && Array.isArray(msg.data.members)) {
        setState(msg.data as PublicState);
        setError(null);
        if (msg.data.party?.phase !== "acting") {
          setMyFestejoConsigna(null);
        }
      } else if (msg.type === "player:private" && msg.data) {
        if (typeof msg.data.festejoConsigna === "string") {
          setMyFestejoConsigna(msg.data.festejoConsigna);
        }
        const role = msg.data.myRole;
        if (role === "impostor" || role === "crew") {
          setMyRole(role);
          setMyWord(msg.data.word);
          setMyCategory(msg.data.category);
          if (!roleRevealShown.current) {
            roleRevealShown.current = true;
            setShowRoleReveal(true);
            window.setTimeout(() => setShowRoleReveal(false), ROLE_REVEAL_MS);
          }
        }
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
        if (msg.error?.code === "MULTI_TAB") {
          setError(
            "Abriste la mesa en otra pestaña. Quedate con una sola.",
          );
        } else {
          setError(msg.error?.message ?? "Error de mesa");
        }
      }
    });
    ws.addEventListener("error", () => {
      setError(
        localParty
          ? "No se pudo conectar a la mesa. ¿Está corriendo PartyKit (npm run dev)?"
          : "No pudimos conectar a la mesa. Reintentando…",
      );
    });
    ws.addEventListener("close", () => {
      if (socketRef.current !== ws) return;
      // partysocket no dispara un evento propio al agotar maxRetries: solo
      // deja de reintentar en silencio y el "close" sigue llegando igual.
      // Sin este chequeo, el usuario queda viendo "Reconectando…" para
      // siempre sin ningún botón para salir de ahí.
      if (ws.retryCount >= MESA_WS_MAX_RETRIES) {
        setReconnectExhausted(true);
        setError((prev) =>
          prev?.includes("otra pestaña")
            ? prev
            : "Se perdió la conexión con la mesa.",
        );
        return;
      }
      setError((prev) =>
        prev?.includes("otra pestaña")
          ? prev
          : localParty
            ? prev
            : "Conexión perdida. Reconectando…",
      );
    });

    return () => {
      socketRef.current = null;
      ws.close();
    };
  }, [code, partyHost, roomToken, connectKey]);

  const me = state?.members.find((m) => m.id === memberId);
  const isHost = me?.isHost ?? false;
  const isGhost = me?.isGhost === true || me?.alive === false;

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

  const submittedRoundRef = useRef<number | null>(null);

  const submitRound = () => {
    if (!state?.round || isGhost) return;
    // El botón se deshabilita recién cuando el server confirma la
    // respuesta (round trip), así que un doble click entre el primer envío
    // y esa confirmación mandaría un segundo "round.answer" de más.
    if (submittedRoundRef.current === state.round.index) return;
    submittedRoundRef.current = state.round.index;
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
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 md:max-w-2xl">
        <SkeletonMesaTable label={`Conectando a ${code}…`} />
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
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 md:max-w-2xl">
        {state.mode === "impostor" ? (
          <ImpostorFinish
            factionWinner={state.factionWinner}
            members={state.members}
            secretWord={state.secretWord}
            finalGuess={state.finalGuess}
            onHome={() => router.push("/")}
          />
        ) : (
          <>
            <h1 className="hh-font-display text-3xl">Mesa cerrada</h1>
            <button
              type="button"
              className="hh-btn-primary mt-8"
              onClick={() => router.push("/")}
            >
              Volver al inicio
            </button>
          </>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 md:max-w-2xl">
      {myRole && (
        <ImpostorRoleReveal
          role={myRole}
          word={myWord}
          category={myCategory}
          visible={showRoleReveal}
        />
      )}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-[var(--hh-muted)]">
            Mesa · {state.mode === "impostor" ? "Impostor" : "Clásico"}
            {isGhost ? " · Fantasma" : ""}
            {myRole && state.mode === "impostor" && !showRoleReveal
              ? ` · vos: ${myRole === "impostor" ? "Impostor" : "Informado"}`
              : ""}
          </p>
          <h1 className="hh-font-display text-2xl tracking-wide">{state.code}</h1>
          {myRole === "crew" && myWord && state.mode === "impostor" && (
            <p className="mt-1 text-xs text-[var(--hh-warm)]">
              Palabra: {myWord}
            </p>
          )}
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
        <div className="mb-4 space-y-3 rounded-lg bg-[var(--hh-surface)] px-3 py-2 text-sm text-[var(--hh-danger)]">
          <p>{error}</p>
          {reconnectExhausted && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="hh-btn-secondary"
                onClick={() => {
                  setError(null);
                  setReconnectExhausted(false);
                  setConnectKey((k) => k + 1);
                }}
              >
                Reintentar
              </button>
              <Link href="/" className="underline">
                Volver al inicio
              </Link>
            </div>
          )}
        </div>
      )}

      {state.phase === "lobby" && (
        <>
          <MesaTable
            members={state.members}
            maxPlayers={state.maxPlayers}
            myId={memberId}
            showScore={state.mode === "classic"}
            reactions={reactions.map((r) => ({
              id: r.id,
              memberId: r.memberId,
              emoji: REACTION_EMOJI[r.reaction] ?? r.reaction,
            }))}
          />

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {REACTION_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className="rounded-full bg-[var(--hh-surface)] px-3 py-2 text-lg"
                onClick={() => send({ type: "lobby.react", reaction: id })}
                aria-label={REACTION_LABEL[id] ?? id}
              >
                {REACTION_EMOJI[id]}
              </button>
            ))}
          </div>

          {isHost && (
            <div className="mt-6">
              <p className="mb-2 text-sm text-[var(--hh-muted)]">
                Tamaño de la mesa (sillas)
              </p>
              <div className="flex flex-wrap gap-2">
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={n < state.members.length}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-30 ${
                      state.maxPlayers === n
                        ? "bg-[var(--hh-warm)] text-black"
                        : "bg-[var(--hh-surface)] text-[var(--hh-text)]"
                    }`}
                    onClick={() => {
                      send({ type: "room.set_max_players", maxPlayers: n });
                      // Optimista: las sillas se reacomodan al instante;
                      // el broadcast del server confirma después.
                      setState((prev) =>
                        prev ? { ...prev, maxPlayers: n } : prev,
                      );
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isHost && state.mode === "classic" && (
            <label className="mt-5 flex items-center justify-between rounded-xl bg-[var(--hh-surface)] px-4 py-3">
              <span>
                <span className="block text-sm font-medium">
                  Prenda del Hincha
                </span>
                <span className="block text-xs text-[var(--hh-muted)]">
                  El último puesto de los juegos fiesta paga una prenda.
                </span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={state.prendaEnabled}
                className={`relative h-7 w-12 rounded-full transition ${
                  state.prendaEnabled
                    ? "bg-[var(--hh-warm)]"
                    : "bg-[var(--hh-line)]"
                }`}
                onClick={() => {
                  const enabled = !state.prendaEnabled;
                  send({ type: "room.set_prenda", enabled });
                  setState((prev) =>
                    prev ? { ...prev, prendaEnabled: enabled } : prev,
                  );
                }}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${
                    state.prendaEnabled ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </label>
          )}

          {isHost && (
            <ImpostorLobbyConfig
              mode={state.mode}
              clueChannel={clueChannel}
              hintMode={hintMode}
              playerCount={state.members.length}
              onChange={({ mode, clueChannel: ch, hintMode: hm }) => {
                setClueChannel(ch);
                setHintMode(hm);
                send({
                  type: "room.set_mode",
                  mode,
                  clueChannel: ch,
                  hintMode: hm,
                });
              }}
            />
          )}

          {!isGhost && (
            <button
              type="button"
              className="hh-btn-secondary mt-6"
              onClick={() => send({ type: "member.ready", ready: !me?.ready })}
            >
              {me?.ready ? "Cancelar listo" : "Estoy listo"}
            </button>
          )}

          {isHost && state.mode === "impostor" && (
            <button
              type="button"
              className="hh-btn-primary mt-8 w-full"
              onClick={() => {
                roleRevealShown.current = false;
                send({ type: "impostor.start" });
              }}
            >
              Empezar Impostor
            </button>
          )}

          {isHost && state.mode === "classic" && (
            <MesaGamePicker
              onStart={(slug) => {
                send({ type: "room.start", gameSlug: slug });
                setTriviaAnswers({});
                setEitherAnswers({});
                setAnswerDraft("");
              }}
              onStartParty={(kind) => send({ type: "party.start", kind })}
            />
          )}
        </>
      )}

      {state.phase === "party" && state.party && (
        <>
          {state.party.kind === "torre" && (
            <MesaPartyTorre
              party={state.party}
              members={state.members}
              myId={memberId}
              now={now}
              onAnswer={(itemId, choiceIndex) =>
                send({ type: "party.answer", itemId, choiceIndex })
              }
              onConfirmPrenda={() => send({ type: "party.confirm" })}
            />
          )}
          {state.party.kind === "hinchada" && (
            <MesaPartyHinchada
              party={state.party}
              members={state.members}
              myId={memberId}
              now={now}
              onAnswer={(itemId, choiceIndex) =>
                send({ type: "party.answer", itemId, choiceIndex })
              }
              onConfirmPrenda={() => send({ type: "party.confirm" })}
            />
          )}
          {state.party.kind === "festejo" && (
            <MesaPartyFestejo
              party={state.party}
              members={state.members}
              myId={memberId}
              now={now}
              myConsigna={myFestejoConsigna}
              onVote={(optionIndex) =>
                send({ type: "party.vote", optionIndex })
              }
              onConfirmPrenda={() => send({ type: "party.confirm" })}
            />
          )}
          {state.party.kind === "duelo" && (
            <MesaPartyDuelo
              party={state.party}
              members={state.members}
              myId={memberId}
              now={now}
              onBet={(target) => send({ type: "party.bet", target })}
              onAnswer={(itemId, choiceIndex) =>
                send({ type: "party.answer", itemId, choiceIndex })
              }
              onConfirmPrenda={() => send({ type: "party.confirm" })}
            />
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
            {isGhost && (
              <p className="mt-4 text-sm text-[var(--hh-muted)]">
                Fantasma: solo mirás esta ronda.
              </p>
            )}
            {state.phase === "playing" && !isGhost && (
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
        </div>
      )}

      {state.phase === "role_reveal" && (
        <p className="text-[var(--hh-muted)]">Revelando roles…</p>
      )}

      {state.phase === "clue_turns" && (
        <ImpostorClueTurns
          members={state.members}
          clues={state.clues ?? []}
          currentTurnMemberId={state.currentTurnMemberId}
          turnOrder={state.turnOrder ?? []}
          clueChannel={state.impostorConfig?.clueChannel ?? "spoken"}
          endsAt={state.clueTurnEndsAt}
          now={now}
          memberId={memberId}
          isHost={isHost}
          isGhost={isGhost}
          clueRound={state.clueRound}
          onSubmitClue={(text) =>
            send({ type: "impostor.submit_clue", text })
          }
          onAdvanceTurn={() => send({ type: "impostor.advance_turn" })}
        />
      )}

      {state.phase === "discussion" && (
        <ImpostorDiscussion
          endsAt={state.discussionEndsAt}
          now={now}
          clues={state.clues ?? []}
          members={state.members}
          isGhost={isGhost}
        />
      )}

      {state.phase === "voting" && (
        <ImpostorBallot
          members={state.members.map((m) => ({
            id: m.id,
            nick: m.nick,
            alive: m.alive !== false,
            isGhost: m.isGhost === true,
          }))}
          voteOptions={state.voteOptions ?? []}
          votedMemberIds={state.votedMemberIds ?? []}
          memberId={memberId}
          endsAt={state.votingEndsAt}
          now={now}
          isGhost={isGhost}
          onVote={(target) => send({ type: "impostor.vote", target })}
        />
      )}

      {state.phase === "vote_results" && (
        <ImpostorEjectReveal
          result={state.lastVoteResult}
          endsAt={state.voteResultsEndsAt}
          now={now}
          phase="vote_results"
        />
      )}

      {state.phase === "final_guess" && (
        <>
          {state.lastVoteResult && (
            <div className="mb-4">
              <ImpostorEjectReveal
                result={state.lastVoteResult}
                endsAt={null}
                now={now}
                phase="final_guess"
              />
            </div>
          )}
          <ImpostorFinalGuess
            endsAt={state.finalGuessEndsAt}
            now={now}
            isImpostor={myRole === "impostor"}
            onGuess={(guess) =>
              send({ type: "impostor.final_guess", guess })
            }
          />
        </>
      )}
    </main>
  );
}
