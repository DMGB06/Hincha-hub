import { describe, expect, it } from "vitest";
import {
  EngineError,
  createEmptyRoom,
  publicRoomState,
  reduce,
  type LiveRoomState,
} from "@/domain/mesa/engine";
import {
  PARTY_BET_MS,
  PARTY_INTRO_MS,
  PARTY_PODIUM_MS,
  PARTY_PRENDA_MS,
  PARTY_QUESTION_MS,
  PARTY_REVEAL_MS,
  TORRE_FALL_PENALTY,
  TORRE_HIT_POINTS,
  TORRE_QUESTION_MS,
  TORRE_TURN_INTRO_MS,
  PartyError,
  advanceParty,
  applyPartyAnswer,
  applyPartyBet,
  applyPartyConfirm,
  buildDueloPairs,
  applyPartyVote,
  createDueloParty,
  createFestejoParty,
  createHinchadaParty,
  createTorreParty,
  buildHinchadaPostas,
  buildHinchadaTeams,
  pickLoser,
  publicPartyState,
  FESTEJO_ACTOR_BONUS,
  FESTEJO_HIT_POINTS,
  HINCHADA_WIN_POINTS,
  type PartyQuestion,
  type PartyState,
  type PrendaCard,
} from "@/domain/mesa/party";

const q = (n: number): PartyQuestion => ({
  id: `q${n}`,
  prompt: `Pregunta ${n}`,
  choices: ["A", "B", "C", "D"],
});

const QS = [q(1), q(2), q(3), q(4)];

describe("party: buildDueloPairs", () => {
  it("parea a todos, determinístico por seed", () => {
    const ids = ["a", "b", "c", "d"];
    const p1 = buildDueloPairs(ids, "s1");
    const p2 = buildDueloPairs(ids, "s1");
    expect(p1).toEqual(p2);
    expect(p1).toHaveLength(2);
    expect(p1.flat().sort()).toEqual(ids.sort());
  });

  it("impares: el último duela de nuevo contra el primero", () => {
    const pairs = buildDueloPairs(["a", "b", "c"], "s2");
    expect(pairs).toHaveLength(2);
    const appearances = pairs.flat();
    expect(new Set(appearances).size).toBe(3);
    expect(appearances).toHaveLength(4);
  });
});

describe("party: duelo estado puro", () => {
  const members = ["a", "b", "c", "d"];

  function freshParty(now = 10_000): PartyState {
    return createDueloParty({ memberIds: members, seed: "seed", questions: QS, now });
  }

  function toQuestionPhase(party: PartyState, now: number): PartyState {
    // intro → bet (hay espectadores) → question
    let p = advanceParty(party, members, party.endsAt).party;
    expect(p.phase).toBe("bet");
    p = advanceParty(p, members, p.endsAt).party;
    expect(p.phase).toBe("question");
    expect(now).toBeGreaterThanOrEqual(0);
    return p;
  }

  it("arranca en intro con scores en cero y falla sin preguntas suficientes", () => {
    const party = freshParty();
    expect(party.phase).toBe("intro");
    expect(party.endsAt).toBe(10_000 + PARTY_INTRO_MS);
    expect(Object.values(party.scores)).toEqual([0, 0, 0, 0]);
    expect(() =>
      createDueloParty({ memberIds: members, seed: "s", questions: [q(1)], now: 0 }),
    ).toThrow(PartyError);
  });

  it("apuestas: solo espectadores, una vez, sobre un duelista", () => {
    let party = freshParty();
    party = advanceParty(party, members, party.endsAt).party;
    expect(party.phase).toBe("bet");
    const [d1, d2] = party.duelo!.pairs[0]!;
    const spectators = members.filter((m) => m !== d1 && m !== d2);

    // duelista no apuesta
    expect(() => applyPartyBet(party, d1, d2, members, 1)).toThrow(/duelistas/i);
    // apostar por un no-duelista falla
    expect(() =>
      applyPartyBet(party, spectators[0]!, spectators[1]!, members, 1),
    ).toThrow(/duelista/i);

    party = applyPartyBet(party, spectators[0]!, d1, members, 1);
    expect(party.phase).toBe("bet");
    expect(() => applyPartyBet(party, spectators[0]!, d2, members, 2)).toThrow(
      /ya apostaste/i,
    );

    // cuando apuesta el último espectador, la pregunta arranca sola
    party = applyPartyBet(party, spectators[1]!, d2, members, 3);
    expect(party.phase).toBe("question");
    expect(party.live?.question.id).toBe("q1");
    expect(party.live?.eligibleIds.sort()).toEqual([d1, d2].sort());
  });

  it("carrera: la primera respuesta correcta gana y reparte puntos con apuestas", () => {
    let party = freshParty();
    party = advanceParty(party, members, party.endsAt).party; // bet
    const [d1, d2] = party.duelo!.pairs[0]!;
    const spectators = members.filter((m) => m !== d1 && m !== d2);
    party = applyPartyBet(party, spectators[0]!, d1, members, 1);
    party = applyPartyBet(party, spectators[1]!, d2, members, 2); // → question
    const t0 = party.live!.startedAt;

    // d2 falla, d1 acierta después: gana d1
    party = applyPartyAnswer(party, {
      memberId: d2,
      itemId: "q1",
      choiceIndex: 1,
      correct: false,
      now: t0 + 800,
    });
    expect(party.phase).toBe("question");
    party = applyPartyAnswer(party, {
      memberId: d1,
      itemId: "q1",
      choiceIndex: 0,
      correct: true,
      now: t0 + 1200,
    });
    expect(party.phase).toBe("reveal");
    expect(party.lastResult?.winnerId).toBe(d1);
    expect(party.lastResult?.correctBetIds).toEqual([spectators[0]!]);
    expect(party.scores[d1]).toBe(150);
    expect(party.scores[spectators[0]!]).toBe(50);
    expect(party.scores[spectators[1]!]).toBe(0);

    // ya resuelto: nadie más puede responder
    expect(() =>
      applyPartyAnswer(party, {
        memberId: d1,
        itemId: "q1",
        choiceIndex: 2,
        correct: false,
        now: t0 + 1300,
      }),
    ).toThrow(PartyError);
  });

  it("todos fallan → se resuelve sin ganador; no elegibles no responden", () => {
    let party = freshParty();
    party = toQuestionPhase(party, 0);
    const [d1, d2] = party.live!.eligibleIds as [string, string];
    const spectator = members.find((m) => m !== d1 && m !== d2)!;

    expect(() =>
      applyPartyAnswer(party, {
        memberId: spectator,
        itemId: party.live!.question.id,
        choiceIndex: 0,
        correct: true,
        now: 1,
      }),
    ).toThrow(/no estás/i);

    party = applyPartyAnswer(party, {
      memberId: d1,
      itemId: party.live!.question.id,
      choiceIndex: 1,
      correct: false,
      now: 1,
    });
    party = applyPartyAnswer(party, {
      memberId: d2,
      itemId: party.live!.question.id,
      choiceIndex: 2,
      correct: false,
      now: 2,
    });
    expect(party.phase).toBe("reveal");
    expect(party.lastResult?.winnerId).toBeNull();
    expect(Object.values(party.scores).every((s) => s === 0)).toBe(true);
  });

  it("timeout de pregunta → reveal sin ganador; luego pasa a la otra pareja y termina en podio", () => {
    let party = freshParty();
    party = toQuestionPhase(party, 0);
    // timeout
    party = advanceParty(party, members, party.endsAt).party;
    expect(party.phase).toBe("reveal");
    expect(party.lastResult?.winnerId).toBeNull();

    // reveal → intro de la segunda pareja (apuestas limpias)
    party = advanceParty(party, members, party.endsAt).party;
    expect(party.phase).toBe("intro");
    expect(party.duelo?.pairIndex).toBe(1);
    expect(party.bets).toEqual({});

    // segunda pareja completa: bet → question → timeout → reveal → podio
    party = advanceParty(party, members, party.endsAt).party; // bet
    party = advanceParty(party, members, party.endsAt).party; // question
    expect(party.live?.question.id).toBe("q2");
    party = advanceParty(party, members, party.endsAt).party; // reveal
    party = advanceParty(party, members, party.endsAt).party; // podium
    expect(party.phase).toBe("podium");

    const done = advanceParty(party, members, party.endsAt);
    expect(done.finished).toBe(true);
    if (done.finished) {
      expect(Object.keys(done.finalScores).sort()).toEqual([...members].sort());
    }
  });

  it("sin espectadores (2 jugadores) se salta la fase de apuestas", () => {
    const two = ["a", "b"];
    let party = createDueloParty({
      memberIds: two,
      seed: "s",
      questions: [q(1)],
      now: 0,
    });
    party = advanceParty(party, two, party.endsAt).party;
    expect(party.phase).toBe("question");
  });

  it("proyección pública: apuestas secretas y sin pregunta fuera de fase", () => {
    let party = freshParty();
    expect(publicPartyState(party)?.question).toBeNull();
    party = advanceParty(party, members, party.endsAt).party; // bet
    const [d1] = party.duelo!.pairs[0]!;
    const spectator = members.find((m) => !party.duelo!.pairs[0]!.includes(m))!;
    party = applyPartyBet(party, spectator, d1, members, 1);
    const pub = publicPartyState(party)!;
    expect(pub.betPlacedIds).toEqual([spectator]);
    expect(JSON.stringify(pub)).not.toContain(`"${spectator}":"${d1}"`);
    expect(pub.lastResult).toBeNull();
  });

  it("tiempos de cada fase", () => {
    let party = freshParty(0);
    expect(party.endsAt).toBe(PARTY_INTRO_MS);
    party = advanceParty(party, members, PARTY_INTRO_MS).party;
    expect(party.endsAt).toBe(PARTY_INTRO_MS + PARTY_BET_MS);
    party = advanceParty(party, members, party.endsAt).party;
    expect(party.endsAt - (PARTY_INTRO_MS + PARTY_BET_MS)).toBe(PARTY_QUESTION_MS);
    party = advanceParty(party, members, party.endsAt).party;
    expect(party.phase).toBe("reveal");
    const revealStart = party.endsAt - PARTY_REVEAL_MS;
    expect(revealStart).toBeGreaterThan(0);
    expect(PARTY_PODIUM_MS).toBeGreaterThan(0);
  });
});

describe("party: Festejo Relámpago", () => {
  const CARDS = [
    {
      id: "c1",
      consigna: "Festejá un gol como DT.",
      distractoras: ["Pedí cambio", "Atajá un penal", "Simulá una falta"] as [string, string, string],
    },
    {
      id: "c2",
      consigna: "Imitá un arquero.",
      distractoras: ["Levantá la copa", "Cantá el hit", "Pedí el VAR"] as [string, string, string],
    },
    {
      id: "c3",
      consigna: "Relatá un gol.",
      distractoras: ["Hacé la ola", "Pedí autógrafo", "Simulá lesión"] as [string, string, string],
    },
  ];

  it("arranque en intro; acting revela opciones pero no la consigna", () => {
    const members = ["a", "b", "c"];
    let party = createFestejoParty({
      memberIds: members,
      seed: "seed",
      consignas: CARDS,
      now: 0,
    });
    expect(party.phase).toBe("intro");
    expect(JSON.stringify(publicPartyState(party))).not.toContain(CARDS[0]!.consigna);

    party = advanceParty(party, members, party.endsAt).party;
    expect(party.phase).toBe("acting");
    const pub = publicPartyState(party)!;
    expect(pub.festejo?.options).toHaveLength(4);
    // Las opciones son públicas (incluyen el texto real); lo secreto es
    // cuál es la correcta — eso no viaja hasta el reveal.
    expect(pub.festejo?.consigna).toBeNull();
    expect(pub.festejo && "correctIndex" in pub.festejo).toBe(false);
    expect(pub.festejo?.options).toContain(CARDS[0]!.consigna);
  });

  it("voto: actor no vota; mayoría acertada da bonus; reveal filtra consigna", () => {
    const members = ["a", "b", "c"];
    let party = createFestejoParty({
      memberIds: members,
      seed: "seed",
      consignas: CARDS,
      now: 0,
    });
    party = advanceParty(party, members, party.endsAt).party;
    const actor = party.festejo!.turnOrder[0]!;
    const voters = members.filter((m) => m !== actor);
    const correct = party.festejo!.correctIndex;

    expect(() => applyPartyVote(party, actor, 0, members, 1)).toThrow(/actor/i);

    party = applyPartyVote(party, voters[0]!, correct, members, 1);
    expect(party.phase).toBe("acting");
    party = applyPartyVote(party, voters[1]!, correct, members, 2);
    expect(party.phase).toBe("reveal");
    expect(party.scores[voters[0]!]).toBe(FESTEJO_HIT_POINTS);
    expect(party.scores[voters[1]!]).toBe(FESTEJO_HIT_POINTS);
    expect(party.scores[actor]).toBe(FESTEJO_ACTOR_BONUS);

    const pub = publicPartyState(party)!;
    expect(pub.festejo?.consigna).toBe(party.festejo!.consignaTexto);
    expect(pub.festejo && "correctIndex" in pub.festejo && pub.festejo.correctIndex).toBe(
      correct,
    );
  });
});

describe("party: Hinchada vs Hinchada", () => {
  const QS6 = Array.from({ length: 6 }, (_, i) => q(i + 1));

  it("equipos balanceados y postas con repetición en impares", () => {
    const even = buildHinchadaTeams(["a", "b", "c", "d"], "s1");
    expect(even.local.length).toBe(2);
    expect(even.visitante.length).toBe(2);
    expect(buildHinchadaTeams(["a", "b", "c", "d"], "s1")).toEqual(even);

    const odd = buildHinchadaTeams(["a", "b", "c"], "s2");
    expect(odd.local.length + odd.visitante.length).toBe(3);
    expect(Math.abs(odd.local.length - odd.visitante.length)).toBe(1);
    const postas = buildHinchadaPostas(odd.local, odd.visitante);
    expect(postas).toHaveLength(Math.max(odd.local.length, odd.visitante.length));
    // El equipo corto aparece más de una vez.
    const short = odd.local.length < odd.visitante.length ? odd.local : odd.visitante;
    const appearances = postas.flat().filter((id) => short.includes(id));
    expect(appearances.length).toBeGreaterThan(short.length);
  });

  it("arranque: intro sin apuestas, 2 elegibles por posta", () => {
    const members = ["a", "b", "c", "d"];
    let party = createHinchadaParty({
      memberIds: members,
      seed: "seed",
      questions: QS6,
      now: 0,
    });
    expect(party.phase).toBe("intro");
    expect(party.hinchada?.teamScores).toEqual({ local: 0, visitante: 0 });
    party = advanceParty(party, members, party.endsAt).party;
    expect(party.phase).toBe("question");
    expect(party.live?.eligibleIds).toHaveLength(2);
  });

  it("gol suma puntos individuales y al equipo correcto", () => {
    const members = ["a", "b", "c", "d"];
    let party = createHinchadaParty({
      memberIds: members,
      seed: "seed",
      questions: QS6,
      now: 0,
    });
    party = advanceParty(party, members, party.endsAt).party;
    const [p1] = party.live!.eligibleIds;
    const isLocal = party.hinchada!.local.includes(p1!);
    party = applyPartyAnswer(party, {
      memberId: p1!,
      itemId: party.live!.question.id,
      choiceIndex: 0,
      correct: true,
      now: party.live!.startedAt + 400,
    });
    expect(party.phase).toBe("reveal");
    expect(party.scores[p1!]).toBe(HINCHADA_WIN_POINTS);
    expect(party.hinchada!.teamScores.local).toBe(isLocal ? 1 : 0);
    expect(party.hinchada!.teamScores.visitante).toBe(isLocal ? 0 : 1);
  });

  it("recorre todas las postas y va al podio; OT si hay empate", () => {
    const members = ["a", "b"];
    let party = createHinchadaParty({
      memberIds: members,
      seed: "seed",
      questions: QS6,
      now: 0,
    });
    // 2 jugadores → 1 posta reglamentaria. Si ambos fallan, empate 0-0 → OT.
    party = advanceParty(party, members, party.endsAt).party; // question
    party = advanceParty(party, members, party.endsAt).party; // timeout reveal
    expect(party.hinchada!.teamScores).toEqual({ local: 0, visitante: 0 });
    party = advanceParty(party, members, party.endsAt).party; // OT intro
    expect(party.phase).toBe("intro");
    expect(party.hinchada!.overtime).toBe(true);
    expect(party.hinchada!.postas).toHaveLength(2);

    party = advanceParty(party, members, party.endsAt).party; // OT question
    const winner = party.live!.eligibleIds[0]!;
    party = applyPartyAnswer(party, {
      memberId: winner,
      itemId: party.live!.question.id,
      choiceIndex: 0,
      correct: true,
      now: 1,
    });
    party = advanceParty(party, members, party.endsAt).party; // podium
    expect(party.phase).toBe("podium");
  });

  it("integración engine: party_start kind hinchada", () => {
    let s = createEmptyRoom({ roomId: "r3", code: "GOL-CCCC" });
    for (let i = 1; i <= 4; i++) {
      s = reduce(s, {
        type: "join",
        memberId: `m${i}`,
        guestId: `g${i}`,
        nick: `Jugador${i}`,
        now: i * 1000,
      }).state;
    }
    s = reduce(s, {
      type: "party_start",
      memberId: "m1",
      kind: "hinchada",
      seed: "seed",
      questions: QS6,
      now: 10_000,
    }).state;
    expect(s.party?.kind).toBe("hinchada");
    expect(publicRoomState(s).party?.hinchada?.local).toHaveLength(2);
    expect(publicRoomState(s).party?.hinchada?.visitante).toHaveLength(2);
  });
});

describe("party: Torre de Presión", () => {
  const members = ["a", "b", "c"];
  const QS8 = Array.from({ length: 8 }, (_, i) => q(i + 1));

  function freshTorre(now = 0): PartyState {
    return createTorreParty({
      memberIds: members,
      seed: "seed",
      questions: QS8,
      now,
    });
  }

  /** intro → question del turno actual. */
  function toQuestion(party: PartyState): PartyState {
    const p = advanceParty(party, members, party.endsAt).party;
    expect(p.phase).toBe("question");
    return p;
  }

  it("arranca en intro con torre estable, límite jugadores+2 y turnos por seed", () => {
    const party = freshTorre();
    expect(party.phase).toBe("intro");
    expect(party.endsAt).toBe(TORRE_TURN_INTRO_MS);
    expect(party.torre?.instability).toBe(0);
    expect(party.torre?.limit).toBe(members.length + 2);
    expect([...party.torre!.turnOrder].sort()).toEqual([...members].sort());
    expect(party.torre?.turnOrder).toEqual(freshTorre().torre?.turnOrder);

    expect(() =>
      createTorreParty({ memberIds: ["a"], seed: "s", questions: QS8, now: 0 }),
    ).toThrow(PartyError);
    expect(() =>
      createTorreParty({ memberIds: members, seed: "s", questions: [], now: 0 }),
    ).toThrow(PartyError);
  });

  it("turno: solo el jugador en turno responde; acierto suma y estabiliza", () => {
    let party = toQuestion(freshTorre());
    expect(party.endsAt - party.live!.startedAt).toBe(TORRE_QUESTION_MS);
    const turnPlayer = party.live!.eligibleIds[0]!;
    expect(party.live!.eligibleIds).toHaveLength(1);
    const other = members.find((m) => m !== turnPlayer)!;

    expect(() =>
      applyPartyAnswer(party, {
        memberId: other,
        itemId: party.live!.question.id,
        choiceIndex: 0,
        correct: true,
        now: 1,
      }),
    ).toThrow(/no estás/i);

    party = applyPartyAnswer(party, {
      memberId: turnPlayer,
      itemId: party.live!.question.id,
      choiceIndex: 0,
      correct: true,
      now: party.live!.startedAt + 700,
    });
    expect(party.phase).toBe("reveal");
    expect(party.scores[turnPlayer]).toBe(TORRE_HIT_POINTS);
    expect(party.torre?.instability).toBe(0);

    // reveal → intro del siguiente turno (rota el jugador)
    const next = advanceParty(party, members, party.endsAt).party;
    expect(next.phase).toBe("intro");
    expect(next.torre?.turnIndex).toBe(1);
    const nextPlayer = next.torre!.turnOrder[1 % members.length];
    expect(advanceParty(next, members, next.endsAt).party.live?.eligibleIds).toEqual([
      nextPlayer,
    ]);
  });

  it("error y timeout inclinan la torre sin puntos", () => {
    let party = toQuestion(freshTorre());
    const turnPlayer = party.live!.eligibleIds[0]!;
    party = applyPartyAnswer(party, {
      memberId: turnPlayer,
      itemId: party.live!.question.id,
      choiceIndex: 1,
      correct: false,
      now: 1,
    });
    expect(party.phase).toBe("reveal");
    expect(party.torre?.instability).toBe(1);
    expect(party.scores[turnPlayer]).toBe(0);
    expect(party.torre?.fellBy).toBeNull();

    // siguiente turno con timeout
    party = advanceParty(party, members, party.endsAt).party; // intro
    party = advanceParty(party, members, party.endsAt).party; // question
    party = advanceParty(party, members, party.endsAt).party; // timeout → reveal
    expect(party.torre?.instability).toBe(2);
  });

  it("la caída la paga el jugador del turno, con castigo, y va al podio", () => {
    let party = toQuestion(freshTorre());
    // Torre al borde: el próximo error la tira.
    party = {
      ...party,
      torre: { ...party.torre!, instability: party.torre!.limit - 1 },
    };
    const turnPlayer = party.live!.eligibleIds[0]!;
    party = applyPartyAnswer(party, {
      memberId: turnPlayer,
      itemId: party.live!.question.id,
      choiceIndex: 3,
      correct: false,
      now: 1,
    });
    expect(party.torre?.fellBy).toBe(turnPlayer);
    expect(party.scores[turnPlayer]).toBe(-TORRE_FALL_PENALTY);

    // Tras la caída no hay siguiente turno: reveal → podio.
    const after = advanceParty(party, members, party.endsAt).party;
    expect(after.phase).toBe("podium");
  });

  it("sin preguntas restantes la partida va al podio", () => {
    let party = freshTorre();
    party = { ...party, questions: QS8.slice(0, 1) };
    party = toQuestion(party);
    party = advanceParty(party, members, party.endsAt).party; // timeout → reveal
    const after = advanceParty(party, members, party.endsAt).party;
    expect(after.phase).toBe("podium");
  });

  it("prenda: paga quien tiró la torre aunque no sea el de menor puntaje", () => {
    const CARD: PrendaCard = { id: "pr09", texto: "Prenda de prueba para la torre.", tipo: "verbal" };
    let party = createTorreParty({
      memberIds: members,
      seed: "seed",
      questions: QS8,
      now: 0,
      prenda: CARD,
    });
    party = {
      ...party,
      phase: "podium",
      endsAt: 100,
      scores: { a: 300, b: 0, c: 100 },
      torre: { ...party.torre!, fellBy: "a" },
    };
    const advanced = advanceParty(party, members, 100);
    expect(advanced.finished).toBe(false);
    expect(advanced.party.phase).toBe("prenda");
    expect(advanced.party.prenda?.targetId).toBe("a");
  });

  it("proyección pública: expone estabilidad y turno, nunca respuestas", () => {
    const party = toQuestion(freshTorre());
    const pub = publicPartyState(party)!;
    expect(pub.torre).toEqual({
      instability: 0,
      limit: members.length + 2,
      fellBy: null,
      turnNumber: 1,
      turnsTotal: QS8.length,
    });
    expect(pub.duelists).toEqual(party.live!.eligibleIds);
    expect(pub.question?.id).toBe("q1");
  });

  it("integración con engine: party_start kind torre funciona", () => {
    let s = createEmptyRoom({ roomId: "r2", code: "GOL-BBBB" });
    for (let i = 1; i <= 3; i++) {
      s = reduce(s, {
        type: "join",
        memberId: `m${i}`,
        guestId: `g${i}`,
        nick: `Jugador${i}`,
        now: i * 1000,
      }).state;
    }
    s = reduce(s, {
      type: "party_start",
      memberId: "m1",
      kind: "torre",
      seed: "seed",
      questions: QS8,
      now: 10_000,
    }).state;
    expect(s.phase).toBe("party");
    expect(s.party?.kind).toBe("torre");
    expect(publicRoomState(s).party?.torre?.limit).toBe(5);
  });
});

describe("party: Prenda del Hincha", () => {
  const members = ["a", "b", "c"];
  const CARD: PrendaCard = {
    id: "pr01",
    texto: "Cantá el hit de tu hinchada a capela durante 10 segundos.",
    tipo: "vocal",
  };

  function partyAtPodium(prenda: PrendaCard | null): PartyState {
    let party = createDueloParty({
      memberIds: members,
      seed: "seed",
      questions: QS,
      now: 0,
      prenda,
    });
    party = { ...party, scores: { a: 300, b: 150, c: 0 } };
    return { ...party, phase: "podium", endsAt: 100 };
  }

  it("pickLoser: menor puntaje; empates deterministas por seed; null con <2", () => {
    const party = partyAtPodium(CARD);
    expect(pickLoser(party, members)).toBe("c");

    const tied = { ...party, scores: { a: 0, b: 0, c: 0 } };
    const first = pickLoser(tied, members);
    expect(first).toBe(pickLoser(tied, members));
    expect(members).toContain(first);

    expect(pickLoser(party, ["a"])).toBeNull();
  });

  it("podio → prenda con carta; → fin sin carta", () => {
    const withCard = advanceParty(partyAtPodium(CARD), members, 100);
    expect(withCard.finished).toBe(false);
    expect(withCard.party.phase).toBe("prenda");
    expect(withCard.party.prenda?.targetId).toBe("c");
    expect(withCard.party.endsAt).toBe(100 + PARTY_PRENDA_MS);

    const without = advanceParty(partyAtPodium(null), members, 100);
    expect(without.finished).toBe(true);
  });

  it("confirmación: sin autoconfirmar, sin repetir, mayoría cierra", () => {
    const { party } = advanceParty(partyAtPodium(CARD), members, 100);
    expect(() => applyPartyConfirm(party, "c", members)).toThrow(
      /autoconfirma/i,
    );

    const one = applyPartyConfirm(party, "a", members);
    // 2 jueces (a, b) → mayoría estricta = 2
    expect(one.done).toBe(false);
    expect(() => applyPartyConfirm(one.party, "a", members)).toThrow(
      /ya confirmaste/i,
    );

    const two = applyPartyConfirm(one.party, "b", members);
    expect(two.done).toBe(true);
  });

  it("timeout de prenda cierra la partida igual", () => {
    const { party } = advanceParty(partyAtPodium(CARD), members, 100);
    const done = advanceParty(party, members, party.endsAt);
    expect(done.finished).toBe(true);
  });

  it("la prenda no se filtra antes de su fase", () => {
    const party = partyAtPodium(CARD);
    const raw = JSON.stringify(publicPartyState(party));
    expect(raw).not.toContain(CARD.texto);
    const revealed = advanceParty(party, members, 100).party;
    const pub = publicPartyState(revealed)!;
    expect(pub.prenda?.texto).toBe(CARD.texto);
    expect(pub.prenda?.targetId).toBe("c");
  });
});

describe("party: integración con engine", () => {
  function roomWithMembers(n: number): LiveRoomState {
    let s = createEmptyRoom({ roomId: "r1", code: "GOL-AAAA" });
    for (let i = 1; i <= n; i++) {
      s = reduce(s, {
        type: "join",
        memberId: `m${i}`,
        guestId: `g${i}`,
        nick: `Jugador${i}`,
        now: i * 1000,
      }).state;
    }
    return s;
  }

  it("party_start: guardas de host, modo y jugadores", () => {
    const s = roomWithMembers(3);
    expect(() =>
      reduce(s, {
        type: "party_start",
        memberId: "m2",
        kind: "duelo",
        seed: "s",
        questions: QS,
        now: 10_000,
      }),
    ).toThrow(/host/i);
    // kind inválido a nivel de tipo runtime (cast) sigue fallando.
    expect(() =>
      reduce(s, {
        type: "party_start",
        memberId: "m1",
        kind: "nope" as "duelo",
        seed: "s",
        questions: QS,
        now: 10_000,
      }),
    ).toThrow(/todavía|listo/i);

    const impostor = reduce(s, {
      type: "set_mode",
      memberId: "m1",
      mode: "impostor",
      clueChannel: "spoken",
      now: 5_000,
    }).state;
    expect(() =>
      reduce(impostor, {
        type: "party_start",
        memberId: "m1",
        kind: "duelo",
        seed: "s",
        questions: QS,
        now: 10_000,
      }),
    ).toThrow(EngineError);
  });

  it("flujo completo: duelo → podio → lobby con totalScore y efecto persistido", () => {
    let s = roomWithMembers(3);
    s = reduce(s, {
      type: "party_start",
      memberId: "m1",
      kind: "duelo",
      seed: "seed",
      questions: QS,
      now: 10_000,
    }).state;
    expect(s.phase).toBe("party");
    expect(s.roundIndex).toBe(1);

    const memberIds = ["m1", "m2", "m3"];
    // Recorre el duelo entero por ticks; cuando hay pregunta, gana el primer duelista.
    let guard = 0;
    while (s.phase === "party" && guard++ < 50) {
      const party = s.party!;
      if (party.phase === "question" && !party.live!.resolved) {
        const winner = party.live!.eligibleIds[0]!;
        s = reduce(s, {
          type: "party_answer",
          memberId: winner,
          itemId: party.live!.question.id,
          choiceIndex: 0,
          correct: true,
          now: party.live!.startedAt + 500,
        }).state;
        continue;
      }
      const result = reduce(s, { type: "tick", now: party.endsAt });
      s = result.state;
      if (s.phase === "lobby") {
        const effect = result.effects.find((e) => e.type === "party_persisted");
        expect(effect).toBeDefined();
        if (effect?.type === "party_persisted") {
          expect(effect.kind).toBe("duelo");
          expect(effect.roundIndex).toBe(1);
          expect(effect.results.length).toBe(3);
          expect(effect.results[0]!.points).toBeGreaterThan(0);
        }
      }
    }
    expect(s.phase).toBe("lobby");
    expect(s.party).toBeNull();
    // Algún miembro sumó puntos de placement y todos quedaron sin ready.
    const total = s.members.reduce((acc, m) => acc + m.totalScore, 0);
    expect(total).toBeGreaterThan(0);
    expect(s.members.every((m) => !m.ready)).toBe(true);
    expect(memberIds.every((id) => s.members.some((m) => m.id === id))).toBe(true);

    // El estado público expone party=null en lobby.
    expect(publicRoomState(s).party).toBeNull();
  });

  it("prenda end-to-end en engine: toggle, fase prenda y cierre por mayoría", () => {
    const CARD: PrendaCard = { id: "pr02", texto: "Relatá un gol imaginario tuyo como relator de radio.", tipo: "vocal" };
    let s = roomWithMembers(3);

    // Guardas del toggle
    expect(() =>
      reduce(s, { type: "set_prenda_enabled", memberId: "m2", enabled: false, now: 1 }),
    ).toThrow(/host/i);
    expect(s.prendaEnabled).toBe(true);

    // Con el toggle apagado, la carta se descarta al iniciar.
    const off = reduce(s, {
      type: "set_prenda_enabled",
      memberId: "m1",
      enabled: false,
      now: 1,
    }).state;
    const offStart = reduce(off, {
      type: "party_start",
      memberId: "m1",
      kind: "duelo",
      seed: "seed",
      questions: QS,
      prenda: CARD,
      now: 10_000,
    }).state;
    expect(offStart.party?.prendaCard).toBeNull();

    // Con el toggle prendido, el flujo termina en prenda y cierra por mayoría.
    s = reduce(s, {
      type: "party_start",
      memberId: "m1",
      kind: "duelo",
      seed: "seed",
      questions: QS,
      prenda: CARD,
      now: 10_000,
    }).state;
    let guard = 0;
    while (s.phase === "party" && s.party!.phase !== "prenda" && guard++ < 50) {
      const party = s.party!;
      if (party.phase === "question" && !party.live!.resolved) {
        s = reduce(s, {
          type: "party_answer",
          memberId: party.live!.eligibleIds[0]!,
          itemId: party.live!.question.id,
          choiceIndex: 0,
          correct: true,
          now: party.live!.startedAt + 500,
        }).state;
        continue;
      }
      s = reduce(s, { type: "tick", now: party.endsAt }).state;
    }
    expect(s.party?.phase).toBe("prenda");
    const target = s.party!.prenda!.targetId;
    const judges = ["m1", "m2", "m3"].filter((id) => id !== target);

    // El estado público ya muestra la prenda en su fase.
    expect(publicRoomState(s).party?.prenda?.texto).toBe(CARD.texto);

    let result = reduce(s, {
      type: "party_confirm",
      memberId: judges[0]!,
      now: 1,
    });
    expect(result.state.phase).toBe("party");
    result = reduce(result.state, {
      type: "party_confirm",
      memberId: judges[1]!,
      now: 2,
    });
    expect(result.state.phase).toBe("lobby");
    expect(
      result.effects.some((e) => e.type === "party_persisted"),
    ).toBe(true);
  });

  it("party_bet y party_answer fuera de fase party fallan", () => {
    const s = roomWithMembers(2);
    expect(() =>
      reduce(s, { type: "party_bet", memberId: "m1", target: "m2", now: 1 }),
    ).toThrow(/party/i);
    expect(() =>
      reduce(s, {
        type: "party_answer",
        memberId: "m1",
        itemId: "q1",
        choiceIndex: 0,
        correct: true,
        now: 1,
      }),
    ).toThrow(/party/i);
  });
});
