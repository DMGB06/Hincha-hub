import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from "@/domain/mesa/code";
import {
  COUNTDOWN_MS,
  EMPTY_TTL_MS,
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  RESULTS_DISPLAY_MS,
  type MesaGameSlug,
  type ReactionId,
  type RoomPhase,
  isReactionId,
} from "@/domain/mesa/phases";
import { rankRound, type PlacementResult } from "@/domain/mesa/scoring";
import {
  MIN_PLAYERS_IMPOSTOR,
  VOTE_RESULTS_MS,
  guessMatchesWord,
  isImpostorParity,
  normalizeClue,
  normalizeGuess,
  shuffleTurnOrder,
  validateImpostorConfig,
  type ClueChannel,
  type HintMode,
  type FactionWinner,
  type ImpostorClue,
  type ImpostorConfig,
  type ImpostorRole,
  type RoomMode,
  type SecretWord,
} from "@/domain/mesa/impostor-config";
import {
  allLivingVoted,
  resolveImpostorVotes,
  type VoteTarget,
} from "@/domain/mesa/impostor-vote";
import {
  PartyError,
  advanceParty,
  applyPartyAnswer,
  applyPartyBet,
  applyPartyConfirm,
  applyPartyVote,
  createDueloParty,
  createFestejoParty,
  createHinchadaParty,
  createTorreParty,
  publicPartyState,
  type ConsignaCard,
  type PartyKind,
  type PartyQuestion,
  type PartyState,
  type PrendaCard,
} from "@/domain/mesa/party";

export type RoomMember = {
  id: string;
  nick: string;
  guestId: string;
  joinedAt: number;
  ready: boolean;
  connected: boolean;
  totalScore: number;
  alive: boolean;
  isGhost: boolean;
  /** Cosmético público (AV4). Nunca secretos de Impostor. */
  avatarLook?: unknown | null;
  leftAt?: number;
};

export type RoundAnswer = {
  rawScore: number;
  answeredMs: number;
  answeredAt: number;
};

export type ActiveRound = {
  index: number;
  gameSlug: MesaGameSlug;
  seed: string;
  publicItems: unknown[];
  startedAt: number;
  endsAt: number;
  answers: Record<string, RoundAnswer>;
};

export type VoteResultPublic = {
  ejectedMemberId: string | null;
  ejectedNick: string | null;
  ejectedWasImpostor: boolean | null;
  reason: "majority" | "skip" | "tie" | "no_votes";
};

export type LiveRoomState = {
  roomId: string;
  code: string;
  phase: RoomPhase;
  mode: RoomMode;
  impostorConfig: ImpostorConfig | null;
  /** Server-only. Never expose via publicRoomState until final reveal. */
  impostorMemberId: string | null;
  /** Server-only secret word. */
  secretWord: SecretWord | null;
  hostMemberId: string | null;
  maxPlayers: number;
  members: RoomMember[];
  selectedGame: MesaGameSlug | null;
  countdownEndsAt: number | null;
  resultsEndsAt: number | null;
  roleRevealEndsAt: number | null;
  clueTurnEndsAt: number | null;
  discussionEndsAt: number | null;
  votingEndsAt: number | null;
  voteResultsEndsAt: number | null;
  finalGuessEndsAt: number | null;
  round: ActiveRound | null;
  party: PartyState | null;
  /** Capa Prenda del Hincha activa (toggle del host en el lobby). */
  prendaEnabled: boolean;
  lastResults: PlacementResult[];
  turnOrder: string[];
  currentTurnIndex: number;
  clueRound: number;
  clues: ImpostorClue[];
  votes: Record<string, VoteTarget>;
  lastVoteResult: VoteResultPublic | null;
  factionWinner: FactionWinner | null;
  finalGuess: string | null;
  emptySince: number | null;
  closedAt: number | null;
  roundIndex: number;
};

export type EngineErrorCode =
  | "VALIDATION"
  | "ROOM_FULL"
  | "ROOM_PLAYING"
  | "ROOM_CLOSED"
  | "NICK_TAKEN"
  | "NOT_HOST"
  | "PHASE_INVALID"
  | "TOO_LATE"
  | "ALREADY_ANSWERED"
  | "MEMBER_NOT_FOUND"
  | "RATE_LIMITED"
  | "NOT_ALIVE"
  | "MODE_INVALID"
  | "IMPOSTOR_MIN_PLAYERS"
  | "ALREADY_VOTED"
  | "NOT_IMPOSTOR"
  | "NOT_YOUR_TURN";

export class EngineError extends Error {
  constructor(
    public code: EngineErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "EngineError";
  }
}

export type EngineEvent =
  | {
      type: "join";
      memberId: string;
      guestId: string;
      nick: string;
      now: number;
      avatarLook?: unknown | null;
    }
  | { type: "leave"; memberId: string; now: number }
  | { type: "ready"; memberId: string; ready: boolean; now: number }
  | { type: "select_game"; memberId: string; gameSlug: MesaGameSlug; now: number }
  | { type: "set_max_players"; memberId: string; maxPlayers: number; now: number }
  | {
      type: "set_mode";
      memberId: string;
      mode: RoomMode;
      clueChannel?: ClueChannel;
      hintMode?: HintMode;
      now: number;
    }
  | {
      type: "start_impostor";
      memberId: string;
      impostorMemberId: string;
      secretWord: SecretWord;
      turnOrder: string[];
      now: number;
    }
  | {
      type: "start";
      memberId: string;
      gameSlug: MesaGameSlug;
      seed: string;
      publicItems: unknown[];
      durationMs: number;
      now: number;
    }
  | {
      type: "answer";
      memberId: string;
      rawScore: number;
      answeredMs: number;
      now: number;
    }
  | {
      type: "submit_clue";
      memberId: string;
      text: string;
      now: number;
    }
  | { type: "advance_turn"; memberId: string; now: number }
  | { type: "vote"; memberId: string; target: VoteTarget; now: number }
  | { type: "final_guess"; memberId: string; guess: string; now: number }
  | {
      type: "party_start";
      memberId: string;
      kind: PartyKind;
      seed: string;
      questions: PartyQuestion[];
      consignas?: ConsignaCard[];
      prenda?: PrendaCard | null;
      now: number;
    }
  | { type: "party_bet"; memberId: string; target: string; now: number }
  | {
      type: "party_answer";
      memberId: string;
      itemId: string;
      choiceIndex: number;
      correct: boolean;
      now: number;
    }
  | {
      type: "party_vote";
      memberId: string;
      optionIndex: number;
      now: number;
    }
  | { type: "party_confirm"; memberId: string; now: number }
  | {
      type: "set_prenda_enabled";
      memberId: string;
      enabled: boolean;
      now: number;
    }
  | { type: "timeout"; now: number }
  | { type: "advance_results"; now: number }
  | { type: "tick"; now: number }
  | { type: "connect"; memberId: string; now: number }
  | { type: "disconnect"; memberId: string; now: number };

export type EngineEffect =
  | { type: "reaction"; memberId: string; reaction: ReactionId; at: number }
  | { type: "round_persisted"; results: PlacementResult[]; round: ActiveRound }
  | {
      type: "vote_persisted";
      afterRoundIndex: number;
      votes: Record<string, VoteTarget>;
      ejectedMemberId: string | null;
      ejectedWasImpostor: boolean | null;
    }
  | {
      type: "match_finished";
      factionWinner: FactionWinner | null;
      mode: RoomMode;
    }
  | {
      type: "party_persisted";
      kind: PartyKind;
      seed: string;
      startedAt: number;
      roundIndex: number;
      results: PlacementResult[];
    };

export type ReduceResult = {
  state: LiveRoomState;
  effects: EngineEffect[];
};

export function createEmptyRoom(input: {
  roomId: string;
  code: string;
  maxPlayers?: number;
  mode?: RoomMode;
  impostorConfig?: ImpostorConfig | null;
}): LiveRoomState {
  const code = normalizeRoomCode(input.code);
  if (!isValidRoomCode(code)) {
    throw new EngineError("VALIDATION", "Código de mesa inválido.");
  }
  return {
    roomId: input.roomId,
    code,
    phase: "lobby",
    mode: input.mode ?? "classic",
    impostorConfig: input.impostorConfig ?? null,
    impostorMemberId: null,
    secretWord: null,
    hostMemberId: null,
    maxPlayers: input.maxPlayers ?? MAX_PLAYERS,
    members: [],
    selectedGame: null,
    countdownEndsAt: null,
    resultsEndsAt: null,
    roleRevealEndsAt: null,
    clueTurnEndsAt: null,
    discussionEndsAt: null,
    votingEndsAt: null,
    voteResultsEndsAt: null,
    finalGuessEndsAt: null,
    round: null,
    party: null,
    prendaEnabled: true,
    lastResults: [],
    turnOrder: [],
    currentTurnIndex: 0,
    clueRound: 0,
    clues: [],
    votes: {},
    lastVoteResult: null,
    factionWinner: null,
    finalGuess: null,
    emptySince: null,
    closedAt: null,
    roundIndex: 0,
  };
}

export function activeMembers(state: LiveRoomState): RoomMember[] {
  return state.members.filter((m) => !m.leftAt);
}

export function livingMembers(state: LiveRoomState): RoomMember[] {
  return activeMembers(state).filter((m) => m.alive && !m.isGhost);
}

function requireMember(state: LiveRoomState, memberId: string): RoomMember {
  const m = state.members.find((x) => x.id === memberId && !x.leftAt);
  if (!m) throw new EngineError("MEMBER_NOT_FOUND", "No estás en la mesa.");
  return m;
}

function requireLiving(state: LiveRoomState, memberId: string): RoomMember {
  const m = requireMember(state, memberId);
  if (!m.alive || m.isGhost) {
    throw new EngineError("NOT_ALIVE", "Los fantasmas no pueden jugar.");
  }
  return m;
}

function pickHost(members: RoomMember[]): string | null {
  const active = members.filter((m) => !m.leftAt);
  if (!active.length) return null;
  return [...active].sort((a, b) => a.joinedAt - b.joinedAt)[0]!.id;
}

/** Como pickHost, pero solo entre miembros con socket conectado. */
function pickConnectedHost(members: RoomMember[]): string | null {
  const connected = members.filter((m) => !m.leftAt && m.connected);
  if (!connected.length) return null;
  return [...connected].sort((a, b) => a.joinedAt - b.joinedAt)[0]!.id;
}

function clearTimers(state: LiveRoomState): LiveRoomState {
  return {
    ...state,
    countdownEndsAt: null,
    resultsEndsAt: null,
    roleRevealEndsAt: null,
    clueTurnEndsAt: null,
    discussionEndsAt: null,
    votingEndsAt: null,
    voteResultsEndsAt: null,
    finalGuessEndsAt: null,
  };
}

function closeRoom(
  state: LiveRoomState,
  now: number,
  factionWinner: FactionWinner | null = state.factionWinner,
): LiveRoomState {
  return {
    ...clearTimers(state),
    phase: "finished",
    closedAt: now,
    round: null,
    emptySince: null,
    hostMemberId: state.hostMemberId,
    factionWinner,
  };
}

/** Convierte errores del dominio party al tipo de error del engine. */
function liftParty<T>(fn: () => T): T {
  try {
    return fn();
  } catch (e) {
    if (e instanceof PartyError) throw new EngineError(e.code, e.message);
    throw e;
  }
}

/** Cierra la partida party: placements → totalScore y vuelta al lobby. */
function finishParty(state: LiveRoomState): ReduceResult {
  const party = state.party;
  if (!party) {
    throw new EngineError("PHASE_INVALID", "No hay partida party activa.");
  }
  const entries = activeMembers(state)
    .filter((m) => party.scores[m.id] !== undefined)
    .map((m) => ({
      memberId: m.id,
      rawScore: party.scores[m.id] ?? 0,
      answeredMs: null,
      timedOut: false,
    }));
  const results = rankRound(entries);
  const members = state.members.map((m) => {
    const row = results.find((r) => r.memberId === m.id);
    if (!row || m.leftAt) return m;
    return { ...m, totalScore: m.totalScore + row.points, ready: false };
  });
  return {
    state: {
      ...clearTimers(state),
      phase: "lobby",
      members,
      lastResults: results,
      party: null,
      round: null,
    },
    effects: [
      {
        type: "party_persisted",
        kind: party.kind,
        seed: party.seed,
        startedAt: party.startedAt,
        roundIndex: state.roundIndex,
        results,
      },
    ],
  };
}

function endRound(state: LiveRoomState, now: number): ReduceResult {
  if (!state.round || state.phase !== "playing") {
    throw new EngineError("PHASE_INVALID", "No hay ronda activa.");
  }
  const living = livingMembers(state);
  const entries = living.map((m) => {
    const ans = state.round!.answers[m.id];
    if (!ans) {
      return {
        memberId: m.id,
        rawScore: 0,
        answeredMs: null,
        timedOut: true,
      };
    }
    return {
      memberId: m.id,
      rawScore: ans.rawScore,
      answeredMs: ans.answeredMs,
      timedOut: false,
    };
  });
  const results = rankRound(entries);
  const members = state.members.map((m) => {
    const row = results.find((r) => r.memberId === m.id);
    if (!row || m.leftAt) return m;
    return { ...m, totalScore: m.totalScore + row.points, ready: false };
  });
  const round = state.round;
  return {
    state: {
      ...state,
      phase: "round_results",
      members,
      lastResults: results,
      resultsEndsAt: now + RESULTS_DISPLAY_MS,
      countdownEndsAt: null,
      round: null,
    },
    effects: [{ type: "round_persisted", results, round }],
  };
}

function openClueTurns(state: LiveRoomState, now: number): LiveRoomState {
  const livingIds = livingMembers(state).map((m) => m.id);
  // Primera ronda: respetar el orden ya asignado al start. Después: rebarajar vivos.
  const reuseFirst =
    state.clueRound === 0 &&
    state.turnOrder.length === livingIds.length &&
    state.turnOrder.every((id) => livingIds.includes(id));
  const turnOrder = reuseFirst
    ? state.turnOrder
    : shuffleTurnOrder(livingIds);
  const ms = state.impostorConfig?.clueTurnMs ?? 30_000;
  return {
    ...clearTimers(state),
    phase: "clue_turns",
    turnOrder,
    currentTurnIndex: 0,
    clueRound: state.clueRound + 1,
    clueTurnEndsAt: now + ms,
    votes: {},
  };
}

function openDiscussion(state: LiveRoomState, now: number): LiveRoomState {
  const ms = state.impostorConfig?.discussionMs ?? 40_000;
  return {
    ...clearTimers(state),
    phase: "discussion",
    discussionEndsAt: now + ms,
    votes: {},
    lastVoteResult: null,
  };
}

function openVoting(state: LiveRoomState, now: number): LiveRoomState {
  const ms = state.impostorConfig?.votingMs ?? 15_000;
  return {
    ...clearTimers(state),
    phase: "voting",
    votingEndsAt: now + ms,
  };
}

function openFinalGuess(state: LiveRoomState, now: number): LiveRoomState {
  const ms = state.impostorConfig?.finalGuessMs ?? 20_000;
  return {
    ...clearTimers(state),
    phase: "final_guess",
    finalGuessEndsAt: now + ms,
  };
}

function advanceClueTurn(state: LiveRoomState, now: number): ReduceResult {
  const nextIndex = state.currentTurnIndex + 1;
  if (nextIndex >= state.turnOrder.length) {
    return { state: openDiscussion(state, now), effects: [] };
  }
  const ms = state.impostorConfig?.clueTurnMs ?? 30_000;
  return {
    state: {
      ...state,
      currentTurnIndex: nextIndex,
      clueTurnEndsAt: now + ms,
    },
    effects: [],
  };
}

function resolveVoting(state: LiveRoomState, now: number): ReduceResult {
  if (state.phase !== "voting") {
    throw new EngineError("PHASE_INVALID", "No hay votación activa.");
  }
  const livingIds = livingMembers(state).map((m) => m.id);
  const resolution = resolveImpostorVotes(state.votes, livingIds);
  let members = state.members;
  let ejectedWasImpostor: boolean | null = null;

  if (resolution.ejectedMemberId) {
    ejectedWasImpostor =
      state.impostorMemberId === resolution.ejectedMemberId;
    members = state.members.map((m) =>
      m.id === resolution.ejectedMemberId
        ? { ...m, alive: false, isGhost: true, ready: false }
        : m,
    );
  }

  const ejectedNick =
    members.find((m) => m.id === resolution.ejectedMemberId)?.nick ?? null;

  const base: LiveRoomState = {
    ...state,
    members,
    votingEndsAt: null,
    lastVoteResult: {
      ejectedMemberId: resolution.ejectedMemberId,
      ejectedNick,
      ejectedWasImpostor,
      reason: resolution.reason,
    },
  };

  const effects: EngineEffect[] = [
    {
      type: "vote_persisted",
      afterRoundIndex: state.clueRound,
      votes: { ...state.votes },
      ejectedMemberId: resolution.ejectedMemberId,
      ejectedWasImpostor,
    },
  ];

  if (ejectedWasImpostor === true) {
    return {
      state: openFinalGuess(base, now),
      effects,
    };
  }

  const nextLiving = livingMembers({ ...base }).map((m) => m.id);
  if (isImpostorParity(nextLiving, state.impostorMemberId)) {
    const finished = closeRoom(base, now, "impostor");
    effects.push({
      type: "match_finished",
      factionWinner: "impostor",
      mode: "impostor",
    });
    return { state: finished, effects };
  }

  return {
    state: {
      ...base,
      phase: "vote_results",
      voteResultsEndsAt: now + VOTE_RESULTS_MS,
    },
    effects,
  };
}

function afterVoteResults(state: LiveRoomState, now: number): ReduceResult {
  // Continue with another clue round (same secret word).
  const next = openClueTurns(
    {
      ...state,
      voteResultsEndsAt: null,
      votes: {},
    },
    now,
  );
  return { state: next, effects: [] };
}

function resolveFinalGuess(
  state: LiveRoomState,
  now: number,
  guess: string | null,
): ReduceResult {
  const secret = state.secretWord?.word ?? "";
  const correct = guess ? guessMatchesWord(guess, secret) : false;
  const factionWinner: FactionWinner = correct ? "impostor" : "crew";
  const finished = closeRoom(
    { ...state, finalGuess: guess },
    now,
    factionWinner,
  );
  return {
    state: finished,
    effects: [
      {
        type: "match_finished",
        factionWinner,
        mode: "impostor",
      },
    ],
  };
}

export function reduce(state: LiveRoomState, event: EngineEvent): ReduceResult {
  if (state.phase === "finished" && event.type !== "tick") {
    throw new EngineError("ROOM_CLOSED", "La mesa ya cerró.");
  }

  switch (event.type) {
    case "join": {
      if (state.phase !== "lobby") {
        throw new EngineError("ROOM_PLAYING", "La mesa ya está jugando.");
      }
      if (activeMembers(state).length >= state.maxPlayers) {
        throw new EngineError("ROOM_FULL", "La mesa está llena.");
      }
      const nickKey = event.nick.trim().toLowerCase();
      if (activeMembers(state).some((m) => m.nick.toLowerCase() === nickKey)) {
        throw new EngineError("NICK_TAKEN", "Ese nick ya está en la mesa.");
      }
      if (state.members.some((m) => m.id === event.memberId && !m.leftAt)) {
        throw new EngineError("VALIDATION", "Ya estás en la mesa.");
      }
      const member: RoomMember = {
        id: event.memberId,
        nick: event.nick.trim(),
        guestId: event.guestId,
        joinedAt: event.now,
        ready: false,
        connected: true,
        totalScore: 0,
        alive: true,
        isGhost: false,
        avatarLook: event.avatarLook ?? null,
      };
      const members = [...state.members, member];
      return {
        state: {
          ...state,
          members,
          hostMemberId: state.hostMemberId ?? member.id,
          emptySince: null,
        },
        effects: [],
      };
    }

    case "leave": {
      const members = state.members.map((m) =>
        m.id === event.memberId && !m.leftAt
          ? { ...m, leftAt: event.now, ready: false, connected: false }
          : m,
      );
      const actives = members.filter((m) => !m.leftAt);
      if (actives.length <= 1) {
        return {
          state: closeRoom({ ...state, members }, event.now),
          effects: [
            {
              type: "match_finished",
              factionWinner: state.factionWinner,
              mode: state.mode,
            },
          ],
        };
      }
      const hostMemberId =
        state.hostMemberId === event.memberId
          ? pickHost(members)
          : state.hostMemberId;
      return {
        state: { ...state, members, hostMemberId, emptySince: null },
        effects: [],
      };
    }

    case "ready": {
      if (state.phase !== "lobby") {
        throw new EngineError("PHASE_INVALID", "Solo en el lobby.");
      }
      requireLiving(state, event.memberId);
      return {
        state: {
          ...state,
          members: state.members.map((m) =>
            m.id === event.memberId ? { ...m, ready: event.ready } : m,
          ),
        },
        effects: [],
      };
    }

    case "select_game": {
      if (state.phase !== "lobby") {
        throw new EngineError("PHASE_INVALID", "Solo en el lobby.");
      }
      if (event.memberId !== state.hostMemberId) {
        throw new EngineError("NOT_HOST", "Solo el host elige el juego.");
      }
      if (state.mode === "impostor") {
        throw new EngineError(
          "MODE_INVALID",
          "En Impostor no se elige minijuego.",
        );
      }
      return {
        state: { ...state, selectedGame: event.gameSlug },
        effects: [],
      };
    }

    case "set_max_players": {
      if (state.phase !== "lobby") {
        throw new EngineError("PHASE_INVALID", "Solo en el lobby.");
      }
      if (event.memberId !== state.hostMemberId) {
        throw new EngineError("NOT_HOST", "Solo el host cambia el tamaño.");
      }
      if (
        !Number.isInteger(event.maxPlayers) ||
        event.maxPlayers < MIN_PLAYERS_TO_START ||
        event.maxPlayers > MAX_PLAYERS
      ) {
        throw new EngineError(
          "VALIDATION",
          `El tamaño de mesa va de ${MIN_PLAYERS_TO_START} a ${MAX_PLAYERS}.`,
        );
      }
      if (activeMembers(state).length > event.maxPlayers) {
        throw new EngineError(
          "VALIDATION",
          "Hay más jugadores sentados que sillas.",
        );
      }
      return {
        state: { ...state, maxPlayers: event.maxPlayers },
        effects: [],
      };
    }

    case "set_mode": {
      if (state.phase !== "lobby") {
        throw new EngineError("PHASE_INVALID", "Solo en el lobby.");
      }
      if (event.memberId !== state.hostMemberId) {
        throw new EngineError("NOT_HOST", "Solo el host cambia el modo.");
      }
      if (event.mode !== "classic" && event.mode !== "impostor") {
        throw new EngineError("MODE_INVALID", "Modo inválido.");
      }
      if (event.mode === "classic") {
        return {
          state: {
            ...state,
            mode: "classic",
            impostorConfig: null,
            impostorMemberId: null,
            secretWord: null,
            turnOrder: [],
            currentTurnIndex: 0,
            clueRound: 0,
            clues: [],
            votes: {},
            lastVoteResult: null,
            factionWinner: null,
            finalGuess: null,
          },
          effects: [],
        };
      }
      if (activeMembers(state).length < MIN_PLAYERS_IMPOSTOR) {
        throw new EngineError(
          "IMPOSTOR_MIN_PLAYERS",
          "Impostor necesita al menos 3 jugadores.",
        );
      }
      const validated = validateImpostorConfig({
        clueChannel: event.clueChannel ?? "spoken",
        hintMode: event.hintMode ?? "categoria",
      });
      if (!validated.ok) {
        throw new EngineError("VALIDATION", validated.reason);
      }
      return {
        state: {
          ...state,
          mode: "impostor",
          impostorConfig: validated.config,
          impostorMemberId: null,
          secretWord: null,
          turnOrder: [],
          currentTurnIndex: 0,
          clueRound: 0,
          clues: [],
          votes: {},
          lastVoteResult: null,
          factionWinner: null,
          finalGuess: null,
          members: state.members.map((m) =>
            m.leftAt ? m : { ...m, alive: true, isGhost: false },
          ),
        },
        effects: [],
      };
    }

    case "start_impostor": {
      if (state.phase !== "lobby") {
        throw new EngineError("PHASE_INVALID", "Solo se inicia desde el lobby.");
      }
      if (event.memberId !== state.hostMemberId) {
        throw new EngineError("NOT_HOST", "Solo el host puede iniciar.");
      }
      if (state.mode !== "impostor") {
        throw new EngineError("MODE_INVALID", "La mesa no está en Impostor.");
      }
      if (!state.impostorConfig) {
        throw new EngineError("VALIDATION", "Falta la config de Impostor.");
      }
      const actives = activeMembers(state);
      if (actives.length < MIN_PLAYERS_IMPOSTOR) {
        throw new EngineError(
          "IMPOSTOR_MIN_PLAYERS",
          "Impostor necesita al menos 3 jugadores.",
        );
      }
      if (!actives.some((m) => m.id === event.impostorMemberId)) {
        throw new EngineError("VALIDATION", "Impostor inválido.");
      }
      if (!event.secretWord.word.trim()) {
        throw new EngineError("VALIDATION", "Falta la palabra secreta.");
      }
      const livingIds = actives.map((m) => m.id);
      const turnOrder =
        event.turnOrder.length === livingIds.length
          ? event.turnOrder
          : shuffleTurnOrder(livingIds);
      const ms = state.impostorConfig.roleRevealMs;
      return {
        state: {
          ...clearTimers(state),
          phase: "role_reveal",
          impostorMemberId: event.impostorMemberId,
          secretWord: event.secretWord,
          turnOrder,
          currentTurnIndex: 0,
          clueRound: 0,
          clues: [],
          votes: {},
          lastVoteResult: null,
          factionWinner: null,
          finalGuess: null,
          roleRevealEndsAt: event.now + ms,
          members: state.members.map((m) =>
            m.leftAt ? m : { ...m, alive: true, isGhost: false, ready: false },
          ),
        },
        effects: [],
      };
    }

    case "start": {
      if (state.phase !== "lobby") {
        throw new EngineError("PHASE_INVALID", "Solo se inicia desde el lobby.");
      }
      if (event.memberId !== state.hostMemberId) {
        throw new EngineError("NOT_HOST", "Solo el host puede iniciar.");
      }
      if (state.mode === "impostor") {
        throw new EngineError(
          "MODE_INVALID",
          "Usá impostor.start en modo Impostor.",
        );
      }
      const actives = activeMembers(state);
      if (actives.length < MIN_PLAYERS_TO_START) {
        throw new EngineError("VALIDATION", "Hacen falta al menos 2 jugadores.");
      }
      if (!event.publicItems.length) {
        throw new EngineError("VALIDATION", "Sin contenido para la ronda.");
      }
      const roundIndex = state.roundIndex + 1;
      return {
        state: {
          ...state,
          phase: "countdown",
          selectedGame: event.gameSlug,
          countdownEndsAt: event.now + COUNTDOWN_MS,
          resultsEndsAt: null,
          discussionEndsAt: null,
          votingEndsAt: null,
          voteResultsEndsAt: null,
          lastResults: [],
          lastVoteResult: null,
          votes: {},
          roundIndex,
          round: {
            index: roundIndex,
            gameSlug: event.gameSlug,
            seed: event.seed,
            publicItems: event.publicItems,
            startedAt: event.now + COUNTDOWN_MS,
            endsAt: event.now + COUNTDOWN_MS + event.durationMs,
            answers: {},
          },
        },
        effects: [],
      };
    }

    case "answer": {
      if (state.phase !== "playing" || !state.round) {
        throw new EngineError("PHASE_INVALID", "No hay ronda en curso.");
      }
      requireLiving(state, event.memberId);
      if (event.now > state.round.endsAt + 2_000) {
        throw new EngineError("TOO_LATE", "Se acabó el tiempo.");
      }
      if (state.round.answers[event.memberId]) {
        throw new EngineError("ALREADY_ANSWERED", "Ya respondiste.");
      }
      const round: ActiveRound = {
        ...state.round,
        answers: {
          ...state.round.answers,
          [event.memberId]: {
            rawScore: event.rawScore,
            answeredMs: event.answeredMs,
            answeredAt: event.now,
          },
        },
      };
      const next = { ...state, round };
      const living = livingMembers(next);
      if (living.every((m) => round.answers[m.id])) {
        return endRound(next, event.now);
      }
      return { state: next, effects: [] };
    }

    case "submit_clue": {
      if (state.phase !== "clue_turns") {
        throw new EngineError("PHASE_INVALID", "No hay turno de pistas.");
      }
      if (state.impostorConfig?.clueChannel !== "typed") {
        throw new EngineError(
          "VALIDATION",
          "Este modo usa pistas habladas.",
        );
      }
      requireLiving(state, event.memberId);
      const current = state.turnOrder[state.currentTurnIndex];
      if (current !== event.memberId) {
        throw new EngineError("NOT_YOUR_TURN", "No es tu turno.");
      }
      const clue = normalizeClue(event.text);
      if (!clue.ok) throw new EngineError("VALIDATION", clue.reason);
      const clues: ImpostorClue[] = [
        ...state.clues,
        {
          memberId: event.memberId,
          text: clue.text,
          spoken: false,
          at: event.now,
          round: state.clueRound,
        },
      ];
      return advanceClueTurn({ ...state, clues }, event.now);
    }

    case "advance_turn": {
      if (state.phase !== "clue_turns") {
        throw new EngineError("PHASE_INVALID", "No hay turno de pistas.");
      }
      if (state.impostorConfig?.clueChannel !== "spoken") {
        throw new EngineError(
          "VALIDATION",
          "Este modo usa pistas escritas.",
        );
      }
      // Host or current speaker can advance after speaking.
      const current = state.turnOrder[state.currentTurnIndex];
      if (
        event.memberId !== state.hostMemberId &&
        event.memberId !== current
      ) {
        throw new EngineError(
          "NOT_HOST",
          "Solo el host o el jugador del turno pueden avanzar.",
        );
      }
      if (current) requireLiving(state, current);
      const clues: ImpostorClue[] = [
        ...state.clues,
        {
          memberId: current!,
          text: null,
          spoken: true,
          at: event.now,
          round: state.clueRound,
        },
      ];
      return advanceClueTurn({ ...state, clues }, event.now);
    }

    case "vote": {
      if (state.phase !== "voting") {
        throw new EngineError("PHASE_INVALID", "No hay votación abierta.");
      }
      requireLiving(state, event.memberId);
      if (state.votes[event.memberId] !== undefined) {
        throw new EngineError("ALREADY_VOTED", "Ya votaste.");
      }
      const livingIds = livingMembers(state).map((m) => m.id);
      if (event.target !== "SKIP" && !livingIds.includes(event.target)) {
        throw new EngineError("VALIDATION", "Objetivo de voto inválido.");
      }
      const votes = { ...state.votes, [event.memberId]: event.target };
      const next = { ...state, votes };
      if (allLivingVoted(votes, livingIds)) {
        return resolveVoting(next, event.now);
      }
      return { state: next, effects: [] };
    }

    case "final_guess": {
      if (state.phase !== "final_guess") {
        throw new EngineError("PHASE_INVALID", "No hay intento final.");
      }
      if (event.memberId !== state.impostorMemberId) {
        throw new EngineError(
          "NOT_IMPOSTOR",
          "Solo el Impostor puede adivinar.",
        );
      }
      const guess = normalizeGuess(event.guess);
      if (!guess.ok) throw new EngineError("VALIDATION", guess.reason);
      return resolveFinalGuess(state, event.now, guess.text);
    }

    case "party_start": {
      if (state.phase !== "lobby") {
        throw new EngineError("PHASE_INVALID", "Solo se inicia desde el lobby.");
      }
      if (event.memberId !== state.hostMemberId) {
        throw new EngineError("NOT_HOST", "Solo el host puede iniciar.");
      }
      if (state.mode === "impostor") {
        throw new EngineError(
          "MODE_INVALID",
          "Los juegos party van en modo Clásico.",
        );
      }
      const actives = activeMembers(state);
      if (actives.length < MIN_PLAYERS_TO_START) {
        throw new EngineError("VALIDATION", "Hacen falta al menos 2 jugadores.");
      }
      if (
        event.kind !== "duelo" &&
        event.kind !== "torre" &&
        event.kind !== "hinchada" &&
        event.kind !== "festejo"
      ) {
        throw new EngineError("VALIDATION", "Ese juego todavía no está listo.");
      }
      const prenda = state.prendaEnabled ? (event.prenda ?? null) : null;
      const memberIds = actives.map((m) => m.id);
      const party = liftParty(() => {
        if (event.kind === "festejo") {
          return createFestejoParty({
            memberIds,
            seed: event.seed,
            consignas: event.consignas ?? [],
            now: event.now,
            prenda,
          });
        }
        if (event.kind === "torre") {
          return createTorreParty({
            memberIds,
            seed: event.seed,
            questions: event.questions,
            now: event.now,
            prenda,
          });
        }
        if (event.kind === "hinchada") {
          return createHinchadaParty({
            memberIds,
            seed: event.seed,
            questions: event.questions,
            now: event.now,
            prenda,
          });
        }
        return createDueloParty({
          memberIds,
          seed: event.seed,
          questions: event.questions,
          now: event.now,
          prenda,
        });
      });
      return {
        state: {
          ...clearTimers(state),
          phase: "party",
          party,
          round: null,
          lastResults: [],
          roundIndex: state.roundIndex + 1,
        },
        effects: [],
      };
    }

    case "party_bet": {
      if (state.phase !== "party" || !state.party) {
        throw new EngineError("PHASE_INVALID", "No hay partida party activa.");
      }
      requireLiving(state, event.memberId);
      const activeIds = activeMembers(state).map((m) => m.id);
      const party = liftParty(() =>
        applyPartyBet(
          state.party!,
          event.memberId,
          event.target,
          activeIds,
          event.now,
        ),
      );
      return { state: { ...state, party }, effects: [] };
    }

    case "party_answer": {
      if (state.phase !== "party" || !state.party) {
        throw new EngineError("PHASE_INVALID", "No hay partida party activa.");
      }
      requireLiving(state, event.memberId);
      const party = liftParty(() =>
        applyPartyAnswer(state.party!, {
          memberId: event.memberId,
          itemId: event.itemId,
          choiceIndex: event.choiceIndex,
          correct: event.correct,
          now: event.now,
        }),
      );
      return { state: { ...state, party }, effects: [] };
    }

    case "party_vote": {
      if (state.phase !== "party" || !state.party) {
        throw new EngineError("PHASE_INVALID", "No hay partida party activa.");
      }
      requireLiving(state, event.memberId);
      const activeIds = activeMembers(state).map((m) => m.id);
      const party = liftParty(() =>
        applyPartyVote(
          state.party!,
          event.memberId,
          event.optionIndex,
          activeIds,
          event.now,
        ),
      );
      return { state: { ...state, party }, effects: [] };
    }

    case "party_confirm": {
      if (state.phase !== "party" || !state.party) {
        throw new EngineError("PHASE_INVALID", "No hay partida party activa.");
      }
      requireLiving(state, event.memberId);
      const activeIds = activeMembers(state).map((m) => m.id);
      const result = liftParty(() =>
        applyPartyConfirm(state.party!, event.memberId, activeIds),
      );
      const next = { ...state, party: result.party };
      if (result.done) return finishParty(next);
      return { state: next, effects: [] };
    }

    case "set_prenda_enabled": {
      if (state.phase !== "lobby") {
        throw new EngineError("PHASE_INVALID", "Solo se cambia en el lobby.");
      }
      if (event.memberId !== state.hostMemberId) {
        throw new EngineError("NOT_HOST", "Solo el host cambia la prenda.");
      }
      return {
        state: { ...state, prendaEnabled: Boolean(event.enabled) },
        effects: [],
      };
    }

    case "timeout": {
      if (state.phase === "playing") return endRound(state, event.now);
      if (state.phase === "voting") return resolveVoting(state, event.now);
      if (state.phase === "clue_turns") {
        const current = state.turnOrder[state.currentTurnIndex];
        const clues: ImpostorClue[] = current
          ? [
              ...state.clues,
              {
                memberId: current,
                text: null,
                spoken: state.impostorConfig?.clueChannel === "spoken",
                at: event.now,
                round: state.clueRound,
              },
            ]
          : state.clues;
        return advanceClueTurn({ ...state, clues }, event.now);
      }
      if (state.phase === "final_guess") {
        return resolveFinalGuess(state, event.now, null);
      }
      throw new EngineError("PHASE_INVALID", "No hay timeout activo.");
    }

    case "advance_results": {
      if (state.phase === "round_results") {
        return {
          state: {
            ...state,
            phase: "lobby",
            resultsEndsAt: null,
            countdownEndsAt: null,
          },
          effects: [],
        };
      }
      if (state.phase === "vote_results") {
        return afterVoteResults(state, event.now);
      }
      throw new EngineError("PHASE_INVALID", "No hay resultados que avanzar.");
    }

    case "connect": {
      const members = state.members.map((m) =>
        m.id === event.memberId && !m.leftAt
          ? { ...m, connected: true }
          : m,
      );
      const actives = members.filter((m) => !m.leftAt);
      return {
        state: {
          ...state,
          members,
          emptySince: actives.length ? null : state.emptySince,
        },
        effects: [],
      };
    }

    case "disconnect": {
      const members = state.members.map((m) =>
        m.id === event.memberId && !m.leftAt
          ? { ...m, connected: false }
          : m,
      );
      const someoneConnected = members.some((m) => !m.leftAt && m.connected);
      const hostMemberId =
        state.hostMemberId === event.memberId
          ? (pickConnectedHost(members) ?? state.hostMemberId)
          : state.hostMemberId;
      return {
        state: {
          ...state,
          members,
          hostMemberId,
          emptySince: someoneConnected ? null : event.now,
        },
        effects: [],
      };
    }

    case "tick": {
      if (state.emptySince && event.now - state.emptySince >= EMPTY_TTL_MS) {
        return {
          state: closeRoom(state, event.now),
          effects: [
            {
              type: "match_finished",
              factionWinner: state.factionWinner,
              mode: state.mode,
            },
          ],
        };
      }
      if (
        state.phase === "countdown" &&
        state.countdownEndsAt &&
        event.now >= state.countdownEndsAt
      ) {
        return {
          state: { ...state, phase: "playing", countdownEndsAt: null },
          effects: [],
        };
      }
      if (
        state.phase === "playing" &&
        state.round &&
        event.now >= state.round.endsAt
      ) {
        return endRound(state, event.now);
      }
      if (
        state.phase === "round_results" &&
        state.resultsEndsAt &&
        event.now >= state.resultsEndsAt
      ) {
        return reduce(state, { type: "advance_results", now: event.now });
      }
      if (
        state.phase === "role_reveal" &&
        state.roleRevealEndsAt &&
        event.now >= state.roleRevealEndsAt
      ) {
        return {
          state: openClueTurns({ ...state, roleRevealEndsAt: null }, event.now),
          effects: [],
        };
      }
      if (
        state.phase === "clue_turns" &&
        state.clueTurnEndsAt &&
        event.now >= state.clueTurnEndsAt
      ) {
        return reduce(state, { type: "timeout", now: event.now });
      }
      if (
        state.phase === "discussion" &&
        state.discussionEndsAt &&
        event.now >= state.discussionEndsAt
      ) {
        return { state: openVoting(state, event.now), effects: [] };
      }
      if (
        state.phase === "voting" &&
        state.votingEndsAt &&
        event.now >= state.votingEndsAt
      ) {
        return resolveVoting(state, event.now);
      }
      if (
        state.phase === "vote_results" &&
        state.voteResultsEndsAt &&
        event.now >= state.voteResultsEndsAt
      ) {
        return reduce(state, { type: "advance_results", now: event.now });
      }
      if (
        state.phase === "final_guess" &&
        state.finalGuessEndsAt &&
        event.now >= state.finalGuessEndsAt
      ) {
        return resolveFinalGuess(state, event.now, null);
      }
      if (
        state.phase === "party" &&
        state.party &&
        event.now >= state.party.endsAt
      ) {
        const activeIds = activeMembers(state).map((m) => m.id);
        const advanced = advanceParty(state.party, activeIds, event.now);
        if (advanced.finished) return finishParty(state);
        return { state: { ...state, party: advanced.party }, effects: [] };
      }
      return { state, effects: [] };
    }

    default:
      return { state, effects: [] };
  }
}

export function tryReact(
  state: LiveRoomState,
  memberId: string,
  reaction: string,
  now: number,
): EngineEffect {
  if (state.phase === "finished") {
    throw new EngineError("ROOM_CLOSED", "La mesa ya cerró.");
  }
  requireMember(state, memberId);
  if (!isReactionId(reaction)) {
    throw new EngineError("VALIDATION", "Reacción inválida.");
  }
  return { type: "reaction", memberId, reaction, at: now };
}

export function roleForMember(
  state: LiveRoomState,
  memberId: string,
): ImpostorRole | null {
  if (state.mode !== "impostor" || !state.impostorMemberId) return null;
  if (!state.members.some((m) => m.id === memberId && !m.leftAt)) return null;
  return state.impostorMemberId === memberId ? "impostor" : "crew";
}

export function privatePayloadForMember(
  state: LiveRoomState,
  memberId: string,
): {
  myRole: ImpostorRole;
  word?: string;
  category?: string | null;
} | null {
  const role = roleForMember(state, memberId);
  if (!role || !state.secretWord) return null;
  if (role === "impostor") {
    return {
      myRole: "impostor",
      category:
        state.impostorConfig?.hintMode === "sin_pista"
          ? null
          : state.secretWord.category,
    };
  }
  return {
    myRole: "crew",
    word: state.secretWord.word,
    category: state.secretWord.category,
  };
}

export function publicRoomState(state: LiveRoomState) {
  const finished = state.phase === "finished";
  const livingIds = livingMembers(state).map((m) => m.id);
  const currentTurnMemberId =
    state.phase === "clue_turns"
      ? (state.turnOrder[state.currentTurnIndex] ?? null)
      : null;

  return {
    roomId: state.roomId,
    code: state.code,
    phase: state.phase,
    mode: state.mode,
    impostorConfig:
      state.mode === "impostor" && state.impostorConfig
        ? {
            clueChannel: state.impostorConfig.clueChannel,
            hintMode: state.impostorConfig.hintMode,
            discussionMs: state.impostorConfig.discussionMs,
            votingMs: state.impostorConfig.votingMs,
            clueTurnMs: state.impostorConfig.clueTurnMs,
            roleRevealMs: state.impostorConfig.roleRevealMs,
            finalGuessMs: state.impostorConfig.finalGuessMs,
          }
        : null,
    hostMemberId: state.hostMemberId,
    maxPlayers: state.maxPlayers,
    selectedGame: state.selectedGame,
    countdownEndsAt: state.countdownEndsAt,
    resultsEndsAt: state.resultsEndsAt,
    roleRevealEndsAt: state.roleRevealEndsAt,
    clueTurnEndsAt: state.clueTurnEndsAt,
    discussionEndsAt: state.discussionEndsAt,
    votingEndsAt: state.votingEndsAt,
    voteResultsEndsAt: state.voteResultsEndsAt,
    finalGuessEndsAt: state.finalGuessEndsAt,
    roundIndex: state.roundIndex,
    clueRound: state.clueRound,
    lastResults: state.lastResults,
    lastVoteResult: state.lastVoteResult,
    factionWinner: state.factionWinner,
    currentTurnMemberId,
    currentTurnIndex:
      state.phase === "clue_turns" ? state.currentTurnIndex : null,
    turnOrder: state.phase === "clue_turns" ? state.turnOrder : [],
    clues: state.clues.map((c) => ({
      memberId: c.memberId,
      text: c.text,
      spoken: c.spoken,
      at: c.at,
      round: c.round,
    })),
    /** Revealed only when finished. */
    secretWord: finished ? state.secretWord?.word ?? null : null,
    secretCategory: finished ? state.secretWord?.category ?? null : null,
    finalGuess: finished ? state.finalGuess : null,
    emptySince: state.emptySince,
    closedAt: state.closedAt,
    voteOptions: state.phase === "voting" ? [...livingIds, "SKIP"] : [],
    votedMemberIds: Object.keys(state.votes),
    party: publicPartyState(state.party),
    prendaEnabled: state.prendaEnabled,
    members: activeMembers(state).map((m) => ({
      id: m.id,
      nick: m.nick,
      ready: m.ready,
      connected: m.connected,
      totalScore: m.totalScore,
      alive: m.alive,
      isGhost: m.isGhost,
      isHost: m.id === state.hostMemberId,
      avatarLook: m.avatarLook ?? null,
      ...(finished && state.mode === "impostor" && state.impostorMemberId
        ? {
            role: (m.id === state.impostorMemberId
              ? "impostor"
              : "crew") as ImpostorRole,
          }
        : {}),
    })),
    round: state.round
      ? {
          index: state.round.index,
          gameSlug: state.round.gameSlug,
          endsAt: state.round.endsAt,
          startedAt: state.round.startedAt,
          items: state.round.publicItems,
          answeredMemberIds: Object.keys(state.round.answers),
        }
      : null,
  };
}

export { generateRoomCode, isValidRoomCode, normalizeRoomCode };

export {
  defaultImpostorConfig,
  shuffleTurnOrder,
  pickImpostorMemberId,
} from "@/domain/mesa/impostor-config";
