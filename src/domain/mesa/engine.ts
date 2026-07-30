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

export type RoomMember = {
  id: string;
  nick: string;
  guestId: string;
  joinedAt: number;
  ready: boolean;
  connected: boolean;
  totalScore: number;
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

export type LiveRoomState = {
  roomId: string;
  code: string;
  phase: RoomPhase;
  hostMemberId: string | null;
  maxPlayers: number;
  members: RoomMember[];
  selectedGame: MesaGameSlug | null;
  countdownEndsAt: number | null;
  resultsEndsAt: number | null;
  round: ActiveRound | null;
  lastResults: PlacementResult[];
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
  | "RATE_LIMITED";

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
    }
  | { type: "leave"; memberId: string; now: number }
  | { type: "ready"; memberId: string; ready: boolean; now: number }
  | { type: "select_game"; memberId: string; gameSlug: MesaGameSlug; now: number }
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
  | { type: "timeout"; now: number }
  | { type: "advance_results"; now: number }
  | { type: "tick"; now: number }
  | { type: "connect"; memberId: string; now: number }
  | { type: "disconnect"; memberId: string; now: number };

export type EngineEffect =
  | { type: "reaction"; memberId: string; reaction: ReactionId; at: number }
  | { type: "round_persisted"; results: PlacementResult[]; round: ActiveRound };

export type ReduceResult = {
  state: LiveRoomState;
  effects: EngineEffect[];
};

export function createEmptyRoom(input: {
  roomId: string;
  code: string;
  maxPlayers?: number;
}): LiveRoomState {
  const code = normalizeRoomCode(input.code);
  if (!isValidRoomCode(code)) {
    throw new EngineError("VALIDATION", "Código de mesa inválido.");
  }
  return {
    roomId: input.roomId,
    code,
    phase: "lobby",
    hostMemberId: null,
    maxPlayers: input.maxPlayers ?? MAX_PLAYERS,
    members: [],
    selectedGame: null,
    countdownEndsAt: null,
    resultsEndsAt: null,
    round: null,
    lastResults: [],
    emptySince: null,
    closedAt: null,
    roundIndex: 0,
  };
}

export function activeMembers(state: LiveRoomState): RoomMember[] {
  return state.members.filter((m) => !m.leftAt);
}

function requireMember(state: LiveRoomState, memberId: string): RoomMember {
  const m = state.members.find((x) => x.id === memberId && !x.leftAt);
  if (!m) throw new EngineError("MEMBER_NOT_FOUND", "No estás en la mesa.");
  return m;
}

function pickHost(members: RoomMember[]): string | null {
  const active = members.filter((m) => !m.leftAt);
  if (!active.length) return null;
  return [...active].sort((a, b) => a.joinedAt - b.joinedAt)[0].id;
}

function closeRoom(state: LiveRoomState, now: number): LiveRoomState {
  return {
    ...state,
    phase: "finished",
    closedAt: now,
    countdownEndsAt: null,
    resultsEndsAt: null,
    round: null,
    emptySince: null,
    hostMemberId: null,
  };
}

function endRound(state: LiveRoomState, now: number): ReduceResult {
  if (!state.round || state.phase !== "playing") {
    throw new EngineError("PHASE_INVALID", "No hay ronda activa.");
  }
  const actives = activeMembers(state);
  const entries = actives.map((m) => {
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

export function reduce(
  state: LiveRoomState,
  event: EngineEvent,
): ReduceResult {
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
      if (
        activeMembers(state).some((m) => m.nick.toLowerCase() === nickKey)
      ) {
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
        return { state: closeRoom({ ...state, members }, event.now), effects: [] };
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
      requireMember(state, event.memberId);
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
      return {
        state: { ...state, selectedGame: event.gameSlug },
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
      if (activeMembers(state).length < MIN_PLAYERS_TO_START) {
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
          lastResults: [],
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
      requireMember(state, event.memberId);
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
      const actives = activeMembers(next);
      if (actives.every((m) => round.answers[m.id])) {
        return endRound(next, event.now);
      }
      return { state: next, effects: [] };
    }

    case "timeout": {
      if (state.phase !== "playing") {
        throw new EngineError("PHASE_INVALID", "No hay ronda en curso.");
      }
      return endRound(state, event.now);
    }

    case "advance_results": {
      if (state.phase !== "round_results") {
        throw new EngineError("PHASE_INVALID", "No hay resultados que avanzar.");
      }
      return {
        state: {
          ...state,
          phase: "lobby",
          resultsEndsAt: null,
          countdownEndsAt: null,
          selectedGame: state.selectedGame,
        },
        effects: [],
      };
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
      return {
        state: {
          ...state,
          members,
          emptySince: someoneConnected ? null : event.now,
        },
        effects: [],
      };
    }

    case "tick": {
      if (
        state.emptySince &&
        event.now - state.emptySince >= EMPTY_TTL_MS
      ) {
        return {
          state: {
            ...closeRoom(state, event.now),
            // expired is durable-only; live phase stays finished
          },
          effects: [],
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

export function publicRoomState(state: LiveRoomState) {
  return {
    roomId: state.roomId,
    code: state.code,
    phase: state.phase,
    hostMemberId: state.hostMemberId,
    maxPlayers: state.maxPlayers,
    selectedGame: state.selectedGame,
    countdownEndsAt: state.countdownEndsAt,
    resultsEndsAt: state.resultsEndsAt,
    roundIndex: state.roundIndex,
    lastResults: state.lastResults,
    emptySince: state.emptySince,
    closedAt: state.closedAt,
    members: activeMembers(state).map((m) => ({
      id: m.id,
      nick: m.nick,
      ready: m.ready,
      connected: m.connected,
      totalScore: m.totalScore,
      isHost: m.id === state.hostMemberId,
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
