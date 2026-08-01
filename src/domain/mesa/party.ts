import { seededShuffle } from "@/domain/games/shuffle";

/**
 * Núcleo de los juegos "party" de la mesa (v. docs/PLAN-MESA-PARTY-5-JUEGOS.md).
 *
 * Este módulo es dominio puro: maneja únicamente `PartyState` y no conoce
 * el resto del estado de la sala. El engine (engine.ts) hace las guardas de
 * sala (host, fase lobby, mínimo de jugadores) y delega acá la mecánica.
 *
 * La pieza central es la "carrera en vivo": una pregunta activa a la vez,
 * solo los elegibles pueden responder y la primera respuesta correcta gana
 * al instante (el orden lo da la llegada de los mensajes al server, que es
 * secuencial dentro del room de PartyKit).
 */

export const PARTY_KINDS = ["duelo", "torre", "hinchada", "festejo"] as const;
export type PartyKind = (typeof PARTY_KINDS)[number];

export const PARTY_LABELS: Record<PartyKind, string> = {
  duelo: "Duelo Relámpago",
  torre: "Torre de Presión",
  hinchada: "Hinchada vs Hinchada",
  festejo: "Festejo Relámpago",
};

export function isPartyKind(value: string): value is PartyKind {
  return (PARTY_KINDS as readonly string[]).includes(value);
}

// Tiempos del loop (ms)
export const PARTY_INTRO_MS = 3_000;
export const PARTY_BET_MS = 6_000;
export const PARTY_QUESTION_MS = 10_000;
export const PARTY_REVEAL_MS = 4_000;
export const PARTY_PODIUM_MS = 8_000;
export const PARTY_PRENDA_MS = 45_000;
export const PARTY_ACTING_MS = 40_000;

// Torre de Presión: turnos más cortos para que la ronda no se arrastre.
export const TORRE_TURN_INTRO_MS = 2_500;
export const TORRE_QUESTION_MS = 9_000;
export const TORRE_REVEAL_MS = 2_500;

// Puntos
export const DUEL_WIN_POINTS = 150;
export const BET_HIT_POINTS = 50;
export const TORRE_HIT_POINTS = 100;
/** El que tira la torre pierde puntos (y paga la prenda). */
export const TORRE_FALL_PENALTY = 50;
/** Hinchada vs Hinchada: ganar tu posta. */
export const HINCHADA_WIN_POINTS = 100;
/** Festejo: acertar la consigna / bonus al actor si la mesa acierta. */
export const FESTEJO_HIT_POINTS = 100;
export const FESTEJO_ACTOR_BONUS = 50;

export type PartyErrorCode =
  | "VALIDATION"
  | "PHASE_INVALID"
  | "NOT_YOUR_TURN"
  | "ALREADY_ANSWERED"
  | "ALREADY_VOTED";

export class PartyError extends Error {
  constructor(
    public code: PartyErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "PartyError";
  }
}

export type PartyQuestion = {
  id: string;
  prompt: string;
  choices: string[];
};

export type PartyAnswerRecord = {
  choiceIndex: number;
  correct: boolean;
  answeredMs: number;
};

export type PartyLiveQuestion = {
  question: PartyQuestion;
  /** Solo estos pueden responder (duelistas, jugador en turno…). */
  eligibleIds: string[];
  startedAt: number;
  answers: Record<string, PartyAnswerRecord>;
  winnerId: string | null;
  resolved: boolean;
};

export type PartyRevealResult = {
  winnerId: string | null;
  /** Apostadores que le pegaron al ganador (vacío si no hubo apuestas). */
  correctBetIds: string[];
};

/** Prenda cargada por el server al iniciar; secreta hasta la fase prenda. */
export type PrendaCard = {
  id: string;
  texto: string;
  tipo: "verbal" | "actuada" | "vocal";
};

export type PartyPhase =
  | "intro"
  | "bet"
  | "question"
  | "acting"
  | "reveal"
  | "podium"
  | "prenda";

/** Consigna del Festejo; el texto real es secreto hasta el reveal. */
export type ConsignaCard = {
  id: string;
  consigna: string;
  distractoras: [string, string, string];
};

export type PartyState = {
  kind: PartyKind;
  phase: PartyPhase;
  endsAt: number;
  seed: string;
  startedAt: number;
  /** Preguntas públicas de la sesión, en orden de consumo. */
  questions: PartyQuestion[];
  questionCursor: number;
  live: PartyLiveQuestion | null;
  /** memberId apostador → memberId al que le apostó. Secreto hasta el reveal. */
  bets: Record<string, string>;
  scores: Record<string, number>;
  lastResult: PartyRevealResult | null;
  /** Duelo: parejas por seed y cuál va. */
  duelo: {
    pairs: Array<[string, string]>;
    pairIndex: number;
  } | null;
  /** Torre de Presión: turnos rotativos y estabilidad compartida. */
  torre: {
    turnOrder: string[];
    /** Turno absoluto (se indexa con módulo sobre turnOrder). */
    turnIndex: number;
    instability: number;
    limit: number;
    /** Quién tiró la torre (paga la prenda y el castigo). */
    fellBy: string | null;
  } | null;
  /** Hinchada vs Hinchada: equipos Local/Visitante y postas. */
  hinchada: {
    local: string[];
    visitante: string[];
    postas: Array<[string, string]>;
    postaIndex: number;
    teamScores: { local: number; visitante: number };
    /** True cuando se está jugando la posta de desempate. */
    overtime: boolean;
  } | null;
  /** Festejo Relámpago: actor rotativo y consigna secreta. */
  festejo: {
    turnOrder: string[];
    actorIndex: number;
    consignas: ConsignaCard[];
    /** Opciones barajadas de la ronda actual (públicas en acting). */
    options: string[];
    /** Índice de la consigna real dentro de options (NUNCA público). */
    correctIndex: number;
    /** Texto de la consigna actual (NUNCA público hasta reveal). */
    consignaTexto: string;
    votes: Record<string, number>;
  } | null;
  /** Prenda del Hincha: carta precargada (null = capa apagada). */
  prendaCard: PrendaCard | null;
  /** Fase prenda en curso: quién paga y quiénes confirmaron. */
  prenda: { targetId: string; confirmIds: string[] } | null;
};

/** Parejas de duelo: todos duelan al menos una vez; si son impares, el último repite contra el primero. */
export function buildDueloPairs(
  memberIds: string[],
  seed: string,
): Array<[string, string]> {
  const shuffled = seededShuffle(memberIds, `${seed}:pairs`);
  const pairs: Array<[string, string]> = [];
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    pairs.push([shuffled[i]!, shuffled[i + 1]!]);
  }
  if (shuffled.length % 2 === 1) {
    pairs.push([shuffled[shuffled.length - 1]!, shuffled[0]!]);
  }
  return pairs;
}

export function createDueloParty(input: {
  memberIds: string[];
  seed: string;
  questions: PartyQuestion[];
  now: number;
  prenda?: PrendaCard | null;
}): PartyState {
  const pairs = buildDueloPairs(input.memberIds, input.seed);
  if (input.questions.length < pairs.length) {
    throw new PartyError("VALIDATION", "Faltan preguntas para todos los duelos.");
  }
  return {
    kind: "duelo",
    phase: "intro",
    endsAt: input.now + PARTY_INTRO_MS,
    seed: input.seed,
    startedAt: input.now,
    questions: input.questions,
    questionCursor: 0,
    live: null,
    bets: {},
    scores: Object.fromEntries(input.memberIds.map((id) => [id, 0])),
    lastResult: null,
    duelo: { pairs, pairIndex: 0 },
    torre: null,
    hinchada: null,
    festejo: null,
    prendaCard: input.prenda ?? null,
    prenda: null,
  };
}

/** Equipos balanceados: shuffle por seed y se alternan Local / Visitante. */
export function buildHinchadaTeams(
  memberIds: string[],
  seed: string,
): { local: string[]; visitante: string[] } {
  const shuffled = seededShuffle(memberIds, `${seed}:teams`);
  const local: string[] = [];
  const visitante: string[] = [];
  for (let i = 0; i < shuffled.length; i++) {
    if (i % 2 === 0) local.push(shuffled[i]!);
    else visitante.push(shuffled[i]!);
  }
  // Con 1 solo jugador no hay partido; el engine ya exige ≥2.
  if (visitante.length === 0 && local.length > 1) {
    visitante.push(local.pop()!);
  }
  return { local, visitante };
}

/**
 * Una posta por plaza del equipo largo. El corto repite jugadores
 * (módulo) para cubrir todas las postas — así los impares no quedan afuera.
 */
export function buildHinchadaPostas(
  local: string[],
  visitante: string[],
): Array<[string, string]> {
  if (!local.length || !visitante.length) return [];
  const n = Math.max(local.length, visitante.length);
  const postas: Array<[string, string]> = [];
  for (let i = 0; i < n; i++) {
    postas.push([local[i % local.length]!, visitante[i % visitante.length]!]);
  }
  return postas;
}

export function createHinchadaParty(input: {
  memberIds: string[];
  seed: string;
  questions: PartyQuestion[];
  now: number;
  prenda?: PrendaCard | null;
}): PartyState {
  if (input.memberIds.length < 2) {
    throw new PartyError("VALIDATION", "Hacen falta al menos 2 jugadores.");
  }
  const { local, visitante } = buildHinchadaTeams(input.memberIds, input.seed);
  const postas = buildHinchadaPostas(local, visitante);
  // +1 por si hay desempate.
  if (input.questions.length < postas.length + 1) {
    throw new PartyError(
      "VALIDATION",
      "Faltan preguntas para todas las postas.",
    );
  }
  return {
    kind: "hinchada",
    phase: "intro",
    endsAt: input.now + PARTY_INTRO_MS,
    seed: input.seed,
    startedAt: input.now,
    questions: input.questions,
    questionCursor: 0,
    live: null,
    bets: {},
    scores: Object.fromEntries(input.memberIds.map((id) => [id, 0])),
    lastResult: null,
    duelo: null,
    torre: null,
    hinchada: {
      local,
      visitante,
      postas,
      postaIndex: 0,
      teamScores: { local: 0, visitante: 0 },
      overtime: false,
    },
    festejo: null,
    prendaCard: input.prenda ?? null,
    prenda: null,
  };
}

export function createTorreParty(input: {
  memberIds: string[];
  seed: string;
  questions: PartyQuestion[];
  now: number;
  prenda?: PrendaCard | null;
}): PartyState {
  if (input.memberIds.length < 2) {
    throw new PartyError("VALIDATION", "Hacen falta al menos 2 jugadores.");
  }
  if (input.questions.length < 1) {
    throw new PartyError("VALIDATION", "No hay preguntas para la torre.");
  }
  const turnOrder = seededShuffle(input.memberIds, `${input.seed}:turns`);
  return {
    kind: "torre",
    phase: "intro",
    endsAt: input.now + TORRE_TURN_INTRO_MS,
    seed: input.seed,
    startedAt: input.now,
    questions: input.questions,
    questionCursor: 0,
    live: null,
    bets: {},
    scores: Object.fromEntries(input.memberIds.map((id) => [id, 0])),
    lastResult: null,
    duelo: null,
    torre: {
      turnOrder,
      turnIndex: 0,
      instability: 0,
      // Escala con la mesa: más jugadores aguantan más errores.
      limit: input.memberIds.length + 2,
      fellBy: null,
    },
    hinchada: null,
    festejo: null,
    prendaCard: input.prenda ?? null,
    prenda: null,
  };
}

/** Baraja consigna real + 3 distractoras; devuelve opciones e índice correcto. */
export function buildFestejoOptions(
  card: ConsignaCard,
  seed: string,
): { options: string[]; correctIndex: number } {
  const raw = [card.consigna, ...card.distractoras];
  const options = seededShuffle(raw, `${seed}:opts:${card.id}`);
  const correctIndex = options.indexOf(card.consigna);
  return { options, correctIndex };
}

export function createFestejoParty(input: {
  memberIds: string[];
  seed: string;
  consignas: ConsignaCard[];
  now: number;
  prenda?: PrendaCard | null;
}): PartyState {
  if (input.memberIds.length < 2) {
    throw new PartyError("VALIDATION", "Hacen falta al menos 2 jugadores.");
  }
  if (input.consignas.length < input.memberIds.length) {
    throw new PartyError(
      "VALIDATION",
      "Faltan consignas para todos los actores.",
    );
  }
  const turnOrder = seededShuffle(input.memberIds, `${input.seed}:actors`);
  const first = input.consignas[0]!;
  const { options, correctIndex } = buildFestejoOptions(
    first,
    `${input.seed}:0`,
  );
  return {
    kind: "festejo",
    phase: "intro",
    endsAt: input.now + PARTY_INTRO_MS,
    seed: input.seed,
    startedAt: input.now,
    questions: [],
    questionCursor: 0,
    live: null,
    bets: {},
    scores: Object.fromEntries(input.memberIds.map((id) => [id, 0])),
    lastResult: null,
    duelo: null,
    torre: null,
    hinchada: null,
    festejo: {
      turnOrder,
      actorIndex: 0,
      consignas: input.consignas,
      options,
      correctIndex,
      consignaTexto: first.consigna,
      votes: {},
    },
    prendaCard: input.prenda ?? null,
    prenda: null,
  };
}

/** Último puesto de la partida (paga la prenda). Empates: seed decide. */
export function pickLoser(
  party: PartyState,
  activeMemberIds: string[],
): string | null {
  const candidates = activeMemberIds.filter(
    (id) => party.scores[id] !== undefined,
  );
  if (candidates.length < 2) return null;
  const minScore = Math.min(...candidates.map((id) => party.scores[id] ?? 0));
  const losers = candidates.filter((id) => (party.scores[id] ?? 0) === minScore);
  if (losers.length === 1) return losers[0]!;
  return seededShuffle(losers, `${party.seed}:loser`)[0] ?? null;
}

/**
 * Confirmación de prenda cumplida (mayoría estricta de los que no pagan).
 * Devuelve `done: true` cuando la mesa dio el visto bueno.
 */
export function applyPartyConfirm(
  party: PartyState,
  memberId: string,
  activeMemberIds: string[],
): { party: PartyState; done: boolean } {
  if (party.phase !== "prenda" || !party.prenda) {
    throw new PartyError("PHASE_INVALID", "No hay prenda en juego.");
  }
  if (memberId === party.prenda.targetId) {
    throw new PartyError("NOT_YOUR_TURN", "La prenda no se autoconfirma.");
  }
  if (party.prenda.confirmIds.includes(memberId)) {
    throw new PartyError("ALREADY_VOTED", "Ya confirmaste la prenda.");
  }
  const confirmIds = [...party.prenda.confirmIds, memberId];
  const judges = activeMemberIds.filter((id) => id !== party.prenda!.targetId);
  const needed = Math.floor(judges.length / 2) + 1;
  return {
    party: { ...party, prenda: { ...party.prenda, confirmIds } },
    done: confirmIds.length >= needed,
  };
}

export function currentEligibleIds(party: PartyState): string[] {
  if (party.kind === "duelo" && party.duelo) {
    const pair = party.duelo.pairs[party.duelo.pairIndex];
    return pair ? [...pair] : [];
  }
  if (party.kind === "torre" && party.torre) {
    const { turnOrder, turnIndex } = party.torre;
    const current = turnOrder[turnIndex % turnOrder.length];
    return current ? [current] : [];
  }
  if (party.kind === "hinchada" && party.hinchada) {
    const pair = party.hinchada.postas[party.hinchada.postaIndex];
    return pair ? [...pair] : [];
  }
  if (party.kind === "festejo" && party.festejo) {
    const actor = party.festejo.turnOrder[party.festejo.actorIndex];
    return actor ? [actor] : [];
  }
  return [];
}

/** Espectadores de la jugada actual: activos que no son elegibles. */
export function spectatorIds(
  party: PartyState,
  activeMemberIds: string[],
): string[] {
  const eligible = new Set(currentEligibleIds(party));
  return activeMemberIds.filter((id) => !eligible.has(id));
}

function questionMsFor(kind: PartyKind): number {
  return kind === "torre" ? TORRE_QUESTION_MS : PARTY_QUESTION_MS;
}

function serveQuestion(party: PartyState, now: number): PartyState {
  const question = party.questions[party.questionCursor];
  if (!question) {
    throw new PartyError("VALIDATION", "No quedan preguntas en la sesión.");
  }
  return {
    ...party,
    phase: "question",
    endsAt: now + questionMsFor(party.kind),
    questionCursor: party.questionCursor + 1,
    live: {
      question,
      eligibleIds: currentEligibleIds(party),
      startedAt: now,
      answers: {},
      winnerId: null,
      resolved: false,
    },
  };
}

/** Torre: acierto suma y estabiliza; error o timeout inclinan la torre. */
function resolveTorreLive(party: PartyState, now: number): PartyState {
  const live = party.live;
  const torre = party.torre;
  if (!live || live.resolved || !torre) return party;
  const winnerId = live.winnerId;
  const scores = { ...party.scores };
  let nextTorre = torre;
  if (winnerId) {
    scores[winnerId] = (scores[winnerId] ?? 0) + TORRE_HIT_POINTS;
  } else {
    const instability = torre.instability + 1;
    const current = torre.turnOrder[torre.turnIndex % torre.turnOrder.length];
    const fell = instability >= torre.limit;
    nextTorre = {
      ...torre,
      instability,
      fellBy: fell ? (current ?? null) : null,
    };
    if (fell && current) {
      scores[current] = (scores[current] ?? 0) - TORRE_FALL_PENALTY;
    }
  }
  return {
    ...party,
    phase: "reveal",
    endsAt: now + TORRE_REVEAL_MS,
    live: { ...live, resolved: true },
    scores,
    torre: nextTorre,
    lastResult: { winnerId, correctBetIds: [] },
  };
}

function resolveHinchadaLive(party: PartyState, now: number): PartyState {
  const live = party.live;
  const hinchada = party.hinchada;
  if (!live || live.resolved || !hinchada) return party;
  const winnerId = live.winnerId;
  const scores = { ...party.scores };
  const teamScores = { ...hinchada.teamScores };
  if (winnerId) {
    scores[winnerId] = (scores[winnerId] ?? 0) + HINCHADA_WIN_POINTS;
    if (hinchada.local.includes(winnerId)) teamScores.local += 1;
    else if (hinchada.visitante.includes(winnerId)) teamScores.visitante += 1;
  }
  return {
    ...party,
    phase: "reveal",
    endsAt: now + PARTY_REVEAL_MS,
    live: { ...live, resolved: true },
    scores,
    hinchada: { ...hinchada, teamScores },
    lastResult: { winnerId, correctBetIds: [] },
  };
}

function resolveLive(party: PartyState, now: number): PartyState {
  if (party.kind === "torre") return resolveTorreLive(party, now);
  if (party.kind === "hinchada") return resolveHinchadaLive(party, now);
  const live = party.live;
  if (!live || live.resolved) return party;
  const winnerId = live.winnerId;
  const correctBetIds = winnerId
    ? Object.entries(party.bets)
        .filter(([, target]) => target === winnerId)
        .map(([bettor]) => bettor)
    : [];
  const scores = { ...party.scores };
  if (winnerId) {
    scores[winnerId] = (scores[winnerId] ?? 0) + DUEL_WIN_POINTS;
    for (const bettor of correctBetIds) {
      scores[bettor] = (scores[bettor] ?? 0) + BET_HIT_POINTS;
    }
  }
  return {
    ...party,
    phase: "reveal",
    endsAt: now + PARTY_REVEAL_MS,
    live: { ...live, resolved: true },
    scores,
    lastResult: { winnerId, correctBetIds },
  };
}

export function applyPartyBet(
  party: PartyState,
  memberId: string,
  target: string,
  activeMemberIds: string[],
  now: number,
): PartyState {
  if (party.phase !== "bet") {
    throw new PartyError("PHASE_INVALID", "No hay apuestas abiertas.");
  }
  const eligible = new Set(currentEligibleIds(party));
  if (eligible.has(memberId)) {
    throw new PartyError("NOT_YOUR_TURN", "Los duelistas no apuestan.");
  }
  if (party.bets[memberId]) {
    throw new PartyError("ALREADY_VOTED", "Ya apostaste este duelo.");
  }
  if (!eligible.has(target)) {
    throw new PartyError("VALIDATION", "Solo podés apostar por un duelista.");
  }
  const bets = { ...party.bets, [memberId]: target };
  const next = { ...party, bets };
  // Si ya apostaron todos los espectadores, arranca la pregunta sin esperar.
  const spectators = spectatorIds(party, activeMemberIds);
  if (spectators.every((id) => bets[id])) {
    return serveQuestion(next, now);
  }
  return next;
}

function resolveFestejo(party: PartyState, now: number): PartyState {
  const f = party.festejo;
  if (!f) return party;
  const actorId = f.turnOrder[f.actorIndex]!;
  const voters = Object.entries(f.votes);
  const correctIds = voters
    .filter(([, idx]) => idx === f.correctIndex)
    .map(([id]) => id);
  const scores = { ...party.scores };
  for (const id of correctIds) {
    scores[id] = (scores[id] ?? 0) + FESTEJO_HIT_POINTS;
  }
  // Bonus al actor si la mayoría de los que votaron acertó.
  if (voters.length > 0 && correctIds.length > voters.length / 2) {
    scores[actorId] = (scores[actorId] ?? 0) + FESTEJO_ACTOR_BONUS;
  }
  return {
    ...party,
    phase: "reveal",
    endsAt: now + PARTY_REVEAL_MS,
    scores,
    lastResult: {
      winnerId: correctIds[0] ?? null,
      correctBetIds: correctIds,
    },
  };
}

/**
 * Voto de un espectador en Festejo (opción 0..3). Si votaron todos,
 * resuelve al instante sin esperar el timer.
 */
export function applyPartyVote(
  party: PartyState,
  memberId: string,
  optionIndex: number,
  activeMemberIds: string[],
  now: number,
): PartyState {
  if (party.phase !== "acting" || !party.festejo) {
    throw new PartyError("PHASE_INVALID", "No hay festejo en curso.");
  }
  const f = party.festejo;
  const actorId = f.turnOrder[f.actorIndex];
  if (memberId === actorId) {
    throw new PartyError("NOT_YOUR_TURN", "El actor no vota.");
  }
  if (f.votes[memberId] !== undefined) {
    throw new PartyError("ALREADY_VOTED", "Ya votaste esta consigna.");
  }
  if (
    !Number.isInteger(optionIndex) ||
    optionIndex < 0 ||
    optionIndex >= f.options.length
  ) {
    throw new PartyError("VALIDATION", "Opción inválida.");
  }
  const votes = { ...f.votes, [memberId]: optionIndex };
  const next = { ...party, festejo: { ...f, votes } };
  const spectators = activeMemberIds.filter((id) => id !== actorId);
  if (spectators.length > 0 && spectators.every((id) => votes[id] !== undefined)) {
    return resolveFestejo(next, now);
  }
  return next;
}

export function applyPartyAnswer(
  party: PartyState,
  input: {
    memberId: string;
    itemId: string;
    choiceIndex: number;
    correct: boolean;
    now: number;
  },
): PartyState {
  if (party.phase !== "question" || !party.live) {
    throw new PartyError("PHASE_INVALID", "No hay pregunta en juego.");
  }
  const live = party.live;
  if (live.resolved) {
    throw new PartyError("PHASE_INVALID", "La jugada ya se resolvió.");
  }
  if (live.question.id !== input.itemId) {
    throw new PartyError("VALIDATION", "Esa pregunta ya no está en juego.");
  }
  if (!live.eligibleIds.includes(input.memberId)) {
    throw new PartyError("NOT_YOUR_TURN", "No estás en esta jugada.");
  }
  if (live.answers[input.memberId]) {
    throw new PartyError("ALREADY_ANSWERED", "Ya respondiste esta pregunta.");
  }
  const answers: Record<string, PartyAnswerRecord> = {
    ...live.answers,
    [input.memberId]: {
      choiceIndex: input.choiceIndex,
      correct: input.correct,
      answeredMs: Math.max(0, input.now - live.startedAt),
    },
  };
  let next: PartyState = { ...party, live: { ...live, answers } };
  if (input.correct && !live.winnerId) {
    // Primera respuesta correcta: gana y se resuelve al instante.
    next = { ...next, live: { ...next.live!, winnerId: input.memberId } };
    return resolveLive(next, input.now);
  }
  // Si todos los elegibles ya respondieron y nadie acertó, se resuelve sin ganador.
  const everyoneAnswered = live.eligibleIds.every((id) => answers[id]);
  if (everyoneAnswered) {
    return resolveLive(next, input.now);
  }
  return next;
}

export type PartyAdvance =
  | { party: PartyState; finished: false }
  | {
      party: PartyState;
      finished: true;
      /** Puntos finales por miembro para convertir a placements. */
      finalScores: Record<string, number>;
    };

/**
 * Avance por timer (tick/alarma). Devuelve `finished: true` cuando el podio
 * terminó y la sala debe volver al lobby.
 */
export function advanceParty(
  party: PartyState,
  activeMemberIds: string[],
  now: number,
): PartyAdvance {
  if (now < party.endsAt) return { party, finished: false };

  switch (party.phase) {
    case "intro": {
      if (party.kind === "festejo" && party.festejo) {
        return {
          party: {
            ...party,
            phase: "acting",
            endsAt: now + PARTY_ACTING_MS,
          },
          finished: false,
        };
      }
      const spectators = spectatorIds(party, activeMemberIds);
      if (party.kind === "duelo" && spectators.length > 0) {
        return {
          party: { ...party, phase: "bet", endsAt: now + PARTY_BET_MS },
          finished: false,
        };
      }
      return { party: serveQuestion(party, now), finished: false };
    }
    case "bet":
      return { party: serveQuestion(party, now), finished: false };
    case "question":
      // Timeout sin ganador (o con respuestas incorrectas de todos).
      return { party: resolveLive(party, now), finished: false };
    case "acting":
      return { party: resolveFestejo(party, now), finished: false };
    case "reveal": {
      if (party.kind === "duelo" && party.duelo) {
        const nextIndex = party.duelo.pairIndex + 1;
        if (nextIndex < party.duelo.pairs.length) {
          return {
            party: {
              ...party,
              phase: "intro",
              endsAt: now + PARTY_INTRO_MS,
              duelo: { ...party.duelo, pairIndex: nextIndex },
              bets: {},
              live: null,
              lastResult: null,
            },
            finished: false,
          };
        }
      }
      if (party.kind === "torre" && party.torre) {
        const fell = party.torre.fellBy !== null;
        const outOfQuestions = party.questionCursor >= party.questions.length;
        if (!fell && !outOfQuestions) {
          return {
            party: {
              ...party,
              phase: "intro",
              endsAt: now + TORRE_TURN_INTRO_MS,
              torre: { ...party.torre, turnIndex: party.torre.turnIndex + 1 },
              live: null,
              lastResult: null,
            },
            finished: false,
          };
        }
      }
      if (party.kind === "hinchada" && party.hinchada) {
        const h = party.hinchada;
        const nextIndex = h.postaIndex + 1;
        if (nextIndex < h.postas.length) {
          return {
            party: {
              ...party,
              phase: "intro",
              endsAt: now + PARTY_INTRO_MS,
              hinchada: { ...h, postaIndex: nextIndex },
              live: null,
              lastResult: null,
            },
            finished: false,
          };
        }
        // Empate al final del tiempo reglamentario → una posta extra.
        if (
          h.teamScores.local === h.teamScores.visitante &&
          !h.overtime &&
          party.questionCursor < party.questions.length
        ) {
          const otPosta: [string, string] = [
            h.local[0]!,
            h.visitante[0]!,
          ];
          return {
            party: {
              ...party,
              phase: "intro",
              endsAt: now + PARTY_INTRO_MS,
              hinchada: {
                ...h,
                postas: [...h.postas, otPosta],
                postaIndex: nextIndex,
                overtime: true,
              },
              live: null,
              lastResult: null,
            },
            finished: false,
          };
        }
      }
      if (party.kind === "festejo" && party.festejo) {
        const nextActor = party.festejo.actorIndex + 1;
        if (nextActor < party.festejo.turnOrder.length) {
          const card = party.festejo.consignas[nextActor]!;
          const built = buildFestejoOptions(
            card,
            `${party.seed}:${nextActor}`,
          );
          return {
            party: {
              ...party,
              phase: "intro",
              endsAt: now + PARTY_INTRO_MS,
              festejo: {
                ...party.festejo,
                actorIndex: nextActor,
                options: built.options,
                correctIndex: built.correctIndex,
                consignaTexto: card.consigna,
                votes: {},
              },
              lastResult: null,
            },
            finished: false,
          };
        }
      }
      return {
        party: { ...party, phase: "podium", endsAt: now + PARTY_PODIUM_MS },
        finished: false,
      };
    }
    case "podium": {
      // Capa Prenda del Hincha: si hay carta cargada, el último puesto paga
      // antes de volver al lobby. En la torre paga quien la tiró.
      if (party.prendaCard && !party.prenda) {
        const targetId =
          party.torre?.fellBy ?? pickLoser(party, activeMemberIds);
        if (targetId) {
          return {
            party: {
              ...party,
              phase: "prenda",
              endsAt: now + PARTY_PRENDA_MS,
              prenda: { targetId, confirmIds: [] },
            },
            finished: false,
          };
        }
      }
      return { party, finished: true, finalScores: { ...party.scores } };
    }
    case "prenda":
      // Timeout sin confirmación suficiente: la partida cierra igual.
      return { party, finished: true, finalScores: { ...party.scores } };
  }
}

/**
 * Proyección pública: sin apuestas individuales hasta el reveal (secretas)
 * y sin respuestas correctas (nunca llegan a este módulo).
 */
export function publicPartyState(party: PartyState | null) {
  if (!party) return null;
  return {
    kind: party.kind,
    phase: party.phase,
    endsAt: party.endsAt,
    duelists: currentEligibleIds(party),
    pairIndex: party.duelo?.pairIndex ?? 0,
    pairsTotal: party.duelo?.pairs.length ?? 0,
    question:
      party.phase === "question" && party.live ? party.live.question : null,
    answeredIds: party.live ? Object.keys(party.live.answers) : [],
    /** Quiénes ya apostaron (sin decir a quién). */
    betPlacedIds: Object.keys(party.bets),
    lastResult: party.phase === "reveal" ? party.lastResult : null,
    scores: party.scores,
    /** Torre de Presión: estado visible de la torre y del turno. */
    torre: party.torre
      ? {
          instability: party.torre.instability,
          limit: party.torre.limit,
          fellBy: party.torre.fellBy,
          turnNumber: party.torre.turnIndex + 1,
          turnsTotal: party.questions.length,
        }
      : null,
    /** Hinchada vs Hinchada: equipos, marcador y posta en cancha. */
    hinchada: party.hinchada
      ? {
          local: party.hinchada.local,
          visitante: party.hinchada.visitante,
          teamScores: party.hinchada.teamScores,
          postaIndex: party.hinchada.postaIndex,
          postasTotal: party.hinchada.postas.length,
          overtime: party.hinchada.overtime,
        }
      : null,
    /** Festejo: opciones y votos públicos; la consigna solo en reveal. */
    festejo: party.festejo
      ? {
          actorId: party.festejo.turnOrder[party.festejo.actorIndex] ?? null,
          actorIndex: party.festejo.actorIndex,
          actorsTotal: party.festejo.turnOrder.length,
          options:
            party.phase === "acting" || party.phase === "reveal"
              ? party.festejo.options
              : [],
          votedIds: Object.keys(party.festejo.votes),
          /** Texto real + índice: solo cuando se revela (sin claves antes). */
          ...(party.phase === "reveal" || party.phase === "podium"
            ? {
                consigna: party.festejo.consignaTexto,
                correctIndex: party.festejo.correctIndex,
              }
            : { consigna: null }),
        }
      : null,
    /** La prenda solo se revela cuando llega su fase. */
    prenda:
      party.phase === "prenda" && party.prenda && party.prendaCard
        ? {
            targetId: party.prenda.targetId,
            confirmIds: party.prenda.confirmIds,
            texto: party.prendaCard.texto,
            tipo: party.prendaCard.tipo,
          }
        : null,
  };
}
