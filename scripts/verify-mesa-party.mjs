// Harness de bots para los juegos party de la mesa (docs/PLAN-MESA-PARTY-5-JUEGOS.md).
// Crea una mesa con 3 bots, corre un Duelo Relámpago completo y verifica:
// carrera (primer acierto gana), apuestas secretas, puntos, podio, persistencia
// y latencia respuesta→reveal. Requiere app en :3000 y PartyKit en :1999.
//
// Uso: node --env-file=.env scripts/verify-mesa-party.mjs

import PartySocket from "partysocket";
import { createClient } from "@supabase/supabase-js";

const app = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const partyHost = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? "127.0.0.1:1999";

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(path, { method = "GET", cookie, body } = {}) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  const response = await fetch(`${app}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Non-JSON ${response.status} ${path}: ${text.slice(0, 160)}`);
  }
  return {
    status: response.status,
    body: json,
    cookie: (response.headers.get("set-cookie") ?? "").split(";")[0],
  };
}

async function createGuest(nick) {
  const response = await request("/api/guest/session", {
    method: "POST",
    body: { nick },
  });
  assert(response.body.ok, `crear guest ${nick}`);
  return response.cookie;
}

function makeClient(credentials, label) {
  const events = [];
  const waiters = [];
  let latestState = null;
  const socket = new PartySocket({
    host: partyHost.includes("://") ? partyHost : `http://${partyHost}`,
    room: credentials.code,
    query: { token: credentials.roomToken },
  });

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    events.push(message);
    if (message.type === "room:state") {
      latestState = message.data;
      const raw = JSON.stringify(message.data);
      // Auditoría de secreto: nunca deben viajar respuestas correctas
      // ni el mapa apostador→apostado.
      // correctIndex de trivia nunca; el de festejo solo en reveal/podium.
      if (
        !message.data.party ||
        (message.data.party.phase !== "reveal" &&
          message.data.party.phase !== "podium")
      ) {
        assert(
          !raw.includes('"correctIndex"'),
          "leak: correctIndex en room:state",
        );
      }
      assert(
        !raw.includes('"bets"'),
        "leak: mapa de apuestas en room:state",
      );
      // La prenda no puede viajar antes de su fase.
      if (message.data.party && message.data.party.phase !== "prenda") {
        assert(
          message.data.party.prenda === null,
          "leak: prenda antes de su fase",
        );
      }
      // Festejo: correctIndex no debe existir hasta el reveal.
      const fest = message.data.party?.festejo;
      if (fest && message.data.party.phase === "acting") {
        assert(fest.consigna === null, "leak: consigna en acting");
        assert(
          !("correctIndex" in fest) || fest.correctIndex === null,
          "leak: correctIndex en acting",
        );
      }
    }
    for (const waiter of [...waiters]) {
      if (waiter.predicate(message)) {
        waiter.resolve(message);
        clearTimeout(waiter.timer);
        waiters.splice(waiters.indexOf(waiter), 1);
      }
    }
  });

  function waitFor(predicate, timeoutMs = 25_000, tag = "evento") {
    const existing = [...events].reverse().find(predicate);
    if (existing) return Promise.resolve(existing);
    return new Promise((resolve, reject) => {
      const waiter = {
        predicate,
        resolve,
        timer: setTimeout(() => {
          const index = waiters.indexOf(waiter);
          if (index >= 0) waiters.splice(index, 1);
          reject(new Error(`timeout esperando ${tag} (${label})`));
        }, timeoutMs),
      };
      waiters.push(waiter);
    });
  }

  return {
    memberId: credentials.memberId,
    label,
    send(payload) {
      socket.send(JSON.stringify(payload));
    },
    waitFor,
    waitState(predicate, timeoutMs, tag) {
      return waitFor(
        (m) => m.type === "room:state" && (!predicate || predicate(m.data)),
        timeoutMs,
        tag ?? "room:state",
      ).then((m) => m.data);
    },
    waitError(code, timeoutMs = 8_000) {
      return waitFor(
        (m) => m.type === "error" && m.error?.code === code,
        timeoutMs,
        `error ${code}`,
      );
    },
    getState() {
      return latestState;
    },
    close() {
      socket.close();
    },
  };
}

async function correctIndexFor(itemId) {
  const { data, error } = await db
    .from("trivia_questions")
    .select("correct_index")
    .eq("id", itemId)
    .single();
  if (error) throw new Error(`trivia lookup ${itemId}: ${error.message}`);
  return data.correct_index;
}

async function cleanup(roomId, nicks) {
  await db
    .from("rooms")
    .update({ status: "finished", closed_at: new Date().toISOString() })
    .eq("id", roomId);
  await db.from("guest_sessions").delete().in("nick", nicks);
}

const step = async (name, fn) => {
  process.stdout.write(`  · ${name}… `);
  try {
    const result = await fn();
    console.log("ok");
    return result;
  } catch (error) {
    console.log("FAIL");
    throw new Error(`${name}: ${error.message}`);
  }
};

async function dueloScenario() {
  console.log("== Verify Mesa Party: Duelo Relámpago ==");
  const suffix = Math.random().toString(36).slice(2, 6);
  const nicks = [`PDuo${suffix}A`, `PDuo${suffix}B`, `PDuo${suffix}C`];
  const cookies = await Promise.all(nicks.map((n) => createGuest(n)));

  const createdResponse = await request("/api/rooms", {
    method: "POST",
    cookie: cookies[0],
    body: { nick: nicks[0] },
  });
  assert(createdResponse.body.ok, "crear room");
  const created = createdResponse.body.data;

  const clients = [makeClient(created, nicks[0])];
  try {
    for (let i = 1; i < 3; i++) {
      const join = await request("/api/rooms/join", {
        method: "POST",
        cookie: cookies[i],
        body: { code: created.code, nick: nicks[i] },
      });
      assert(join.body.ok, `join ${nicks[i]}`);
      clients.push(makeClient(join.body.data, nicks[i]));
    }
    const [host] = clients;
    const byId = new Map(clients.map((c) => [c.memberId, c]));

    await step("lobby con 3 jugadores", () =>
      host.waitState((s) => s.phase === "lobby" && s.members.length === 3),
    );

    const t0 = Date.now();
    host.send({ type: "party.start", kind: "duelo" });
    const startedState = await step("party.start → fase party (intro)", () =>
      host.waitState((s) => s.phase === "party" && s.party?.phase === "intro"),
    );
    console.log(`    (arranque en ${Date.now() - t0}ms)`);
    const pairsTotal = startedState.party.pairsTotal;
    assert(pairsTotal === 2, `3 jugadores ⇒ 2 duelos, vino ${pairsTotal}`);

    const scoresSeen = new Map(clients.map((c) => [c.memberId, 0]));

    for (let duel = 0; duel < pairsTotal; duel++) {
      const bet = await step(`duelo ${duel + 1}: fase de apuestas`, () =>
        host.waitState(
          (s) =>
            s.party?.phase === "bet" && s.party?.pairIndex === duel,
          20_000,
          `bet duelo ${duel + 1}`,
        ),
      );
      const duelists = bet.party.duelists;
      assert(duelists.length === 2, "hay 2 duelistas");
      const spectator = clients.find((c) => !duelists.includes(c.memberId));
      const winner = byId.get(duelists[0]);
      const loser = byId.get(duelists[1]);

      // Negativo: un duelista no puede apostar.
      winner.send({ type: "party.bet", target: duelists[1] });
      await step(`duelo ${duel + 1}: duelista no puede apostar`, () =>
        winner.waitError("NOT_YOUR_TURN"),
      );

      // El único espectador apuesta por duelists[0] → la pregunta arranca sola.
      spectator.send({ type: "party.bet", target: duelists[0] });
      const question = await step(
        `duelo ${duel + 1}: apuesta completa dispara la pregunta`,
        () =>
          host.waitState(
            (s) =>
              s.party?.phase === "question" &&
              s.party?.question &&
              s.party?.pairIndex === duel,
            10_000,
            "pregunta",
          ),
      );
      assert(
        question.party.betPlacedIds.includes(spectator.memberId),
        "betPlacedIds registra al espectador",
      );

      // Negativo: el espectador no puede responder.
      spectator.send({
        type: "party.answer",
        itemId: question.party.question.id,
        choiceIndex: 0,
      });
      await step(`duelo ${duel + 1}: espectador no puede responder`, () =>
        spectator.waitError("NOT_YOUR_TURN"),
      );

      const correct = await correctIndexFor(question.party.question.id);
      // El perdedor falla primero; el ganador acierta después y gana igual
      // (la carrera premia el primer ACIERTO, no la primera respuesta).
      loser.send({
        type: "party.answer",
        itemId: question.party.question.id,
        choiceIndex: (correct + 1) % 4,
      });
      await host.waitState(
        (s) =>
          s.party?.pairIndex === duel &&
          s.party?.phase === "question" &&
          s.party?.answeredIds?.includes(loser.memberId),
        8_000,
        "respuesta del perdedor",
      );
      const tAnswer = Date.now();
      winner.send({
        type: "party.answer",
        itemId: question.party.question.id,
        choiceIndex: correct,
      });
      const reveal = await step(`duelo ${duel + 1}: acierto → reveal`, () =>
        host.waitState(
          (s) =>
            s.party?.phase === "reveal" &&
            s.party?.lastResult &&
            s.party?.pairIndex === duel,
          8_000,
          "reveal",
        ),
      );
      const revealMs = Date.now() - tAnswer;
      console.log(`    (respuesta→reveal en ${revealMs}ms)`);
      assert(revealMs < 1_500, `reveal lento: ${revealMs}ms`);
      assert(
        reveal.party.lastResult.winnerId === winner.memberId,
        "ganó el que acertó primero",
      );
      assert(
        reveal.party.lastResult.correctBetIds.includes(spectator.memberId),
        "la apuesta acertada aparece en el reveal",
      );

      const expectedWinner = scoresSeen.get(winner.memberId) + 150;
      const expectedSpectator = scoresSeen.get(spectator.memberId) + 50;
      assert(
        reveal.party.scores[winner.memberId] === expectedWinner,
        `ganador +150 (esperado ${expectedWinner}, vino ${reveal.party.scores[winner.memberId]})`,
      );
      assert(
        reveal.party.scores[spectator.memberId] === expectedSpectator,
        `apostador +50 (esperado ${expectedSpectator}, vino ${reveal.party.scores[spectator.memberId]})`,
      );
      scoresSeen.set(winner.memberId, expectedWinner);
      scoresSeen.set(spectator.memberId, expectedSpectator);
    }

    await step("podio", () =>
      host.waitState((s) => s.party?.phase === "podium", 15_000, "podium"),
    );

    // Prenda del Hincha (capa activada por defecto): la paga el último puesto.
    const prendaState = await step("prenda para el último puesto", () =>
      host.waitState(
        (s) => s.party?.phase === "prenda" && s.party?.prenda,
        15_000,
        "prenda",
      ),
    );
    const prenda = prendaState.party.prenda;
    assert(prenda.texto?.length > 10, "la prenda tiene texto");
    const minScore = Math.min(...[...scoresSeen.values()]);
    assert(
      (scoresSeen.get(prenda.targetId) ?? 0) === minScore,
      "la prenda cae en el último puesto",
    );

    // Negativo: el que paga no puede autoconfirmar.
    const targetClient = byId.get(prenda.targetId);
    targetClient.send({ type: "party.confirm" });
    await step("prenda: sin autoconfirmación", () =>
      targetClient.waitError("NOT_YOUR_TURN"),
    );

    // Mayoría de la mesa confirma (2 de 2 jueces) y la partida cierra.
    for (const c of clients) {
      if (c.memberId !== prenda.targetId) c.send({ type: "party.confirm" });
    }

    const lobby = await step("vuelta al lobby con placements", () =>
      host.waitState(
        (s) => s.phase === "lobby" && (s.lastResults?.length ?? 0) === 3,
        20_000,
        "lobby final",
      ),
    );
    assert(lobby.party === null, "party limpia al terminar");
    const totals = lobby.members.map((m) => m.totalScore);
    assert(
      totals.some((t) => t > 0),
      "los placements sumaron totalScore",
    );

    await step("ronda persistida en DB (party_duelo)", async () => {
      const { data, error } = await db
        .from("room_rounds")
        .select("game_slug, round_index, room_round_results(placement, points)")
        .eq("room_id", created.roomId)
        .eq("game_slug", "party_duelo");
      if (error) throw new Error(error.message);
      assert(data.length === 1, `esperaba 1 ronda party_duelo, hay ${data.length}`);
      assert(
        data[0].room_round_results.length === 3,
        "3 resultados persistidos",
      );
    });

    console.log("Verify Mesa Party (duelo + prenda) OK");
  } finally {
    for (const c of clients) c.close();
    await cleanup(created.roomId, nicks);
  }
}

async function torreScenario() {
  console.log("== Verify Mesa Party: Torre de Presión ==");
  const suffix = Math.random().toString(36).slice(2, 6);
  const nicks = [`PTor${suffix}A`, `PTor${suffix}B`, `PTor${suffix}C`];
  const cookies = await Promise.all(nicks.map((n) => createGuest(n)));

  const createdResponse = await request("/api/rooms", {
    method: "POST",
    cookie: cookies[0],
    body: { nick: nicks[0] },
  });
  assert(createdResponse.body.ok, "crear room");
  const created = createdResponse.body.data;

  const clients = [makeClient(created, nicks[0])];
  try {
    for (let i = 1; i < 3; i++) {
      const join = await request("/api/rooms/join", {
        method: "POST",
        cookie: cookies[i],
        body: { code: created.code, nick: nicks[i] },
      });
      assert(join.body.ok, `join ${nicks[i]}`);
      clients.push(makeClient(join.body.data, nicks[i]));
    }
    const [host] = clients;
    const byId = new Map(clients.map((c) => [c.memberId, c]));

    await step("lobby con 3 jugadores", () =>
      host.waitState((s) => s.phase === "lobby" && s.members.length === 3),
    );

    host.send({ type: "party.start", kind: "torre" });
    const started = await step("party.start torre → intro con torre estable", () =>
      host.waitState(
        (s) => s.phase === "party" && s.party?.kind === "torre",
        15_000,
        "torre intro",
      ),
    );
    const limit = started.party.torre.limit;
    assert(limit === 5, `3 jugadores ⇒ límite 5, vino ${limit}`);
    assert(started.party.torre.instability === 0, "torre arranca estable");

    // Guion determinístico: turno 1 acierta; después todos fallan hasta la caída.
    let fellBy = null;
    let expectedInstability = 0;
    const scoresSeen = new Map(clients.map((c) => [c.memberId, 0]));

    for (let turn = 1; turn <= 1 + limit; turn++) {
      const q = await step(`turno ${turn}: pregunta para el jugador en turno`, () =>
        host.waitState(
          (s) =>
            s.party?.phase === "question" &&
            s.party?.question &&
            s.party?.torre?.turnNumber === turn,
          15_000,
          `pregunta turno ${turn}`,
        ),
      );
      assert(q.party.duelists.length === 1, "un solo elegible por turno");
      const turnPlayer = byId.get(q.party.duelists[0]);

      if (turn === 1) {
        // Negativo: otro jugador no puede responder el turno ajeno.
        const intruder = clients.find((c) => c !== turnPlayer);
        intruder.send({
          type: "party.answer",
          itemId: q.party.question.id,
          choiceIndex: 0,
        });
        await step("turno ajeno rechazado", () =>
          intruder.waitError("NOT_YOUR_TURN"),
        );
      }

      const correct = await correctIndexFor(q.party.question.id);
      const answerRight = turn === 1;
      turnPlayer.send({
        type: "party.answer",
        itemId: q.party.question.id,
        choiceIndex: answerRight ? correct : (correct + 1) % 4,
      });
      if (!answerRight) expectedInstability += 1;

      const reveal = await host.waitState(
        (s) => s.party?.phase === "reveal" && s.party?.torre?.turnNumber === turn,
        10_000,
        `reveal turno ${turn}`,
      );
      assert(
        reveal.party.torre.instability === expectedInstability,
        `inestabilidad ${expectedInstability}, vino ${reveal.party.torre.instability}`,
      );
      if (answerRight) {
        const expected = scoresSeen.get(turnPlayer.memberId) + 100;
        assert(
          reveal.party.scores[turnPlayer.memberId] === expected,
          `acierto +100 (vino ${reveal.party.scores[turnPlayer.memberId]})`,
        );
        scoresSeen.set(turnPlayer.memberId, expected);
      }
      if (expectedInstability >= limit) {
        fellBy = reveal.party.torre.fellBy;
        assert(
          fellBy === turnPlayer.memberId,
          "la caída la paga el jugador del turno",
        );
        assert(
          reveal.party.scores[turnPlayer.memberId] ===
            scoresSeen.get(turnPlayer.memberId) - 50,
          "castigo -50 por tirar la torre",
        );
        console.log(`    (la torre cayó en el turno ${turn}, como se esperaba)`);
        break;
      }
    }
    assert(fellBy, "la torre tenía que caer");

    await step("caída → podio", () =>
      host.waitState((s) => s.party?.phase === "podium", 10_000, "podium"),
    );

    const prendaState = await step("prenda para el que tiró la torre", () =>
      host.waitState(
        (s) => s.party?.phase === "prenda" && s.party?.prenda,
        15_000,
        "prenda",
      ),
    );
    assert(
      prendaState.party.prenda.targetId === fellBy,
      "la prenda cae en quien tiró la torre",
    );

    for (const c of clients) {
      if (c.memberId !== fellBy) c.send({ type: "party.confirm" });
    }
    await step("vuelta al lobby", () =>
      host.waitState(
        (s) =>
          s.phase === "lobby" &&
          s.party === null &&
          (s.lastResults?.length ?? 0) === 3,
        25_000,
        "lobby final",
      ),
    );

    await step("ronda persistida en DB (party_torre)", async () => {
      // Pequeño poll: el persist es await en PartyKit, pero a veces el
      // broadcast de lobby llega un pelín antes de que Supabase sea visible.
      let data = [];
      let lastError = null;
      for (let attempt = 0; attempt < 8; attempt++) {
        const res = await db
          .from("room_rounds")
          .select("game_slug, room_round_results(placement, points)")
          .eq("room_id", created.roomId)
          .eq("game_slug", "party_torre");
        if (res.error) lastError = res.error.message;
        data = res.data ?? [];
        if (data.length >= 1) break;
        await new Promise((r) => setTimeout(r, 400));
      }
      if (lastError) throw new Error(lastError);
      if (data.length !== 1) {
        const all = await db
          .from("room_rounds")
          .select("game_slug, round_index")
          .eq("room_id", created.roomId);
        throw new Error(
          `esperaba 1 ronda party_torre, hay ${data.length}. Todas: ${JSON.stringify(all.data)}`,
        );
      }
      assert(data[0].room_round_results.length === 3, "3 resultados persistidos");
    });

    console.log("Verify Mesa Party (torre + prenda) OK");
  } finally {
    for (const c of clients) c.close();
    await cleanup(created.roomId, nicks);
  }
}

async function hinchadaScenario(playerCount) {
  console.log(`== Verify Mesa Party: Hinchada vs Hinchada (${playerCount} jugadores) ==`);
  const suffix = Math.random().toString(36).slice(2, 6);
  const nicks = Array.from(
    { length: playerCount },
    (_, i) => `PHin${suffix}${String.fromCharCode(65 + i)}`,
  );
  const cookies = await Promise.all(nicks.map((n) => createGuest(n)));

  const createdResponse = await request("/api/rooms", {
    method: "POST",
    cookie: cookies[0],
    body: { nick: nicks[0] },
  });
  assert(createdResponse.body.ok, "crear room");
  const created = createdResponse.body.data;

  const clients = [makeClient(created, nicks[0])];
  try {
    for (let i = 1; i < playerCount; i++) {
      const join = await request("/api/rooms/join", {
        method: "POST",
        cookie: cookies[i],
        body: { code: created.code, nick: nicks[i] },
      });
      assert(join.body.ok, `join ${nicks[i]}`);
      clients.push(makeClient(join.body.data, nicks[i]));
    }
    const [host] = clients;
    const byId = new Map(clients.map((c) => [c.memberId, c]));

    await step(`lobby con ${playerCount} jugadores`, () =>
      host.waitState(
        (s) => s.phase === "lobby" && s.members.length === playerCount,
      ),
    );

    host.send({ type: "party.start", kind: "hinchada" });
    const started = await step("party.start hinchada → intro con equipos", () =>
      host.waitState(
        (s) => s.phase === "party" && s.party?.kind === "hinchada",
        15_000,
        "hinchada intro",
      ),
    );
    const h0 = started.party.hinchada;
    assert(h0.local.length + h0.visitante.length === playerCount, "todos asignados");
    assert(
      Math.abs(h0.local.length - h0.visitante.length) <= 1,
      "equipos balanceados",
    );
    const expectedPostas = Math.max(h0.local.length, h0.visitante.length);
    assert(h0.postasTotal === expectedPostas, `postas ${expectedPostas}`);

    // Cada posta: gana el primer duelista (siempre Local o Visitante según el seed).
    for (let posta = 0; posta < expectedPostas; posta++) {
      const q = await step(`posta ${posta + 1}: pregunta`, () =>
        host.waitState(
          (s) =>
            s.party?.phase === "question" &&
            s.party?.question &&
            s.party?.hinchada?.postaIndex === posta,
          15_000,
          `pregunta posta ${posta + 1}`,
        ),
      );
      assert(q.party.duelists.length === 2, "2 en cancha");
      // Negativo en la primera posta: un banquillo no puede responder.
      if (posta === 0) {
        const bench = clients.find((c) => !q.party.duelists.includes(c.memberId));
        if (bench) {
          bench.send({
            type: "party.answer",
            itemId: q.party.question.id,
            choiceIndex: 0,
          });
          await step("banquillo no responde", () =>
            bench.waitError("NOT_YOUR_TURN"),
          );
        }
      }
      const winner = byId.get(q.party.duelists[0]);
      const correct = await correctIndexFor(q.party.question.id);
      winner.send({
        type: "party.answer",
        itemId: q.party.question.id,
        choiceIndex: correct,
      });
      const reveal = await host.waitState(
        (s) =>
          s.party?.phase === "reveal" &&
          s.party?.hinchada?.postaIndex === posta,
        10_000,
        `reveal posta ${posta + 1}`,
      );
      assert(
        reveal.party.lastResult.winnerId === winner.memberId,
        "ganó el de la cancha",
      );
      assert(
        reveal.party.scores[winner.memberId] >= 100,
        "suma +100 individual",
      );
      const goals =
        reveal.party.hinchada.teamScores.local +
        reveal.party.hinchada.teamScores.visitante;
      assert(goals === posta + 1, `marcador con ${posta + 1} goles`);
    }

    // Puede haber OT si quedó empate; resolvemos postas extra hasta el podio.
    let guard = 0;
    while (guard++ < 20) {
      const s = host.getState();
      if (s?.party?.phase === "podium" || s?.party?.phase === "prenda") break;
      if (s?.party?.phase === "question" && s.party.question) {
        const winner = byId.get(s.party.duelists[0]);
        const correct = await correctIndexFor(s.party.question.id);
        winner.send({
          type: "party.answer",
          itemId: s.party.question.id,
          choiceIndex: correct,
        });
        await host.waitState(
          (st) => st.party?.phase === "reveal",
          10_000,
          "OT reveal",
        );
        continue;
      }
      await host.waitState(
        (st) =>
          st.party?.phase === "question" ||
          st.party?.phase === "podium" ||
          st.party?.phase === "prenda",
        15_000,
        "avance hinchada",
      );
    }

    await step("podio", () =>
      host.waitState(
        (s) => s.party?.phase === "podium" || s.party?.phase === "prenda",
        20_000,
        "cierre hinchada",
      ),
    );

    // Podio → prenda (si está activa) → confirmaciones → lobby.
    // Ojo: el lobby inicial también tiene party=null; exigir lastResults.
    const afterPodium = await host.waitState(
      (s) =>
        s.party?.phase === "prenda" ||
        (s.phase === "lobby" &&
          s.party === null &&
          (s.lastResults?.length ?? 0) === playerCount),
      20_000,
      "post-podio",
    );
    if (afterPodium.party?.phase === "prenda") {
      for (const c of clients) {
        if (c.memberId !== afterPodium.party.prenda.targetId) {
          c.send({ type: "party.confirm" });
        }
      }
    }

    await step("vuelta al lobby", () =>
      host.waitState(
        (s) =>
          s.phase === "lobby" &&
          s.party === null &&
          (s.lastResults?.length ?? 0) === playerCount,
        25_000,
        "lobby final",
      ),
    );

    await step("ronda persistida en DB (party_hinchada)", async () => {
      let data = [];
      for (let attempt = 0; attempt < 8; attempt++) {
        const res = await db
          .from("room_rounds")
          .select("game_slug, room_round_results(placement, points)")
          .eq("room_id", created.roomId)
          .eq("game_slug", "party_hinchada");
        data = res.data ?? [];
        if (data.length >= 1) break;
        await new Promise((r) => setTimeout(r, 400));
      }
      assert(
        data.length === 1,
        `esperaba 1 ronda party_hinchada, hay ${data.length}`,
      );
      assert(
        data[0].room_round_results.length === playerCount,
        `${playerCount} resultados persistidos`,
      );
    });

    console.log(`Verify Mesa Party (hinchada ${playerCount}) OK`);
  } finally {
    for (const c of clients) c.close();
    await cleanup(created.roomId, nicks);
  }
}

async function festejoScenario() {
  console.log("== Verify Mesa Party: Festejo Relámpago ==");
  const suffix = Math.random().toString(36).slice(2, 6);
  const nicks = [`PFes${suffix}A`, `PFes${suffix}B`, `PFes${suffix}C`];
  const cookies = await Promise.all(nicks.map((n) => createGuest(n)));

  const createdResponse = await request("/api/rooms", {
    method: "POST",
    cookie: cookies[0],
    body: { nick: nicks[0] },
  });
  assert(createdResponse.body.ok, "crear room");
  const created = createdResponse.body.data;

  const clients = [makeClient(created, nicks[0])];
  const privates = new Map();
  try {
    for (let i = 1; i < 3; i++) {
      const join = await request("/api/rooms/join", {
        method: "POST",
        cookie: cookies[i],
        body: { code: created.code, nick: nicks[i] },
      });
      assert(join.body.ok, `join ${nicks[i]}`);
      clients.push(makeClient(join.body.data, nicks[i]));
    }
    // Escuchar player:private en cada cliente.
    for (const c of clients) {
      // makeClient ya captura events; re-hook via waitFor on private.
      privates.set(c.memberId, null);
    }
    const [host] = clients;
    const byId = new Map(clients.map((c) => [c.memberId, c]));

    await step("lobby con 3 jugadores", () =>
      host.waitState((s) => s.phase === "lobby" && s.members.length === 3),
    );

    host.send({ type: "party.start", kind: "festejo" });
    await step("party.start festejo → intro", () =>
      host.waitState(
        (s) => s.phase === "party" && s.party?.kind === "festejo",
        15_000,
        "festejo intro",
      ),
    );

    // 3 actores (uno por jugador).
    for (let round = 0; round < 3; round++) {
      const acting = await step(`actor ${round + 1}: fase acting`, () =>
        host.waitState(
          (s) =>
            s.party?.phase === "acting" &&
            s.party?.festejo?.actorIndex === round,
          15_000,
          `acting ${round + 1}`,
        ),
      );
      const actorId = acting.party.festejo.actorId;
      assert(acting.party.festejo.options.length === 4, "4 opciones");
      assert(acting.party.festejo.consigna === null, "sin consigna pública");
      assert(
        acting.party.festejo.correctIndex == null,
        "sin correctIndex público",
      );

      // El actor recibe player:private; los demás no.
      const actorClient = byId.get(actorId);
      const priv = await actorClient.waitFor(
        (m) =>
          m.type === "player:private" &&
          typeof m.data?.festejoConsigna === "string",
        8_000,
        "consigna privada",
      );
      const secret = priv.data.festejoConsigna;
      assert(secret.length > 5, "consigna privada con texto");

      // Negativo: el actor no vota.
      actorClient.send({ type: "party.vote", optionIndex: 0 });
      await step(`actor ${round + 1}: actor no vota`, () =>
        actorClient.waitError("NOT_YOUR_TURN"),
      );

      // Los espectadores votan la opción que coincide con la consigna secreta.
      const correctIdx = acting.party.festejo.options.indexOf(secret);
      assert(correctIdx >= 0, "la consigna privada está entre las opciones");
      for (const c of clients) {
        if (c.memberId === actorId) continue;
        c.send({ type: "party.vote", optionIndex: correctIdx });
      }

      const reveal = await step(`actor ${round + 1}: reveal`, () =>
        host.waitState(
          (s) =>
            s.party?.phase === "reveal" &&
            s.party?.festejo?.actorIndex === round,
          10_000,
          "reveal",
        ),
      );
      assert(
        reveal.party.festejo.consigna === secret,
        "reveal muestra la consigna",
      );
      assert(
        reveal.party.festejo.correctIndex === correctIdx,
        "reveal muestra el índice",
      );
      assert(
        reveal.party.lastResult.correctBetIds.length === 2,
        "ambos espectadores acertaron",
      );
      assert(
        reveal.party.scores[actorId] >= 50,
        "actor recibe bonus por mayoría",
      );
    }

    await step("podio", () =>
      host.waitState(
        (s) => s.party?.phase === "podium" || s.party?.phase === "prenda",
        15_000,
        "podio festejo",
      ),
    );

    const afterPodium = await host.waitState(
      (s) =>
        s.party?.phase === "prenda" ||
        (s.phase === "lobby" &&
          s.party === null &&
          (s.lastResults?.length ?? 0) === 3),
      20_000,
      "post-podio festejo",
    );
    if (afterPodium.party?.phase === "prenda") {
      for (const c of clients) {
        if (c.memberId !== afterPodium.party.prenda.targetId) {
          c.send({ type: "party.confirm" });
        }
      }
    }

    await step("vuelta al lobby", () =>
      host.waitState(
        (s) =>
          s.phase === "lobby" &&
          s.party === null &&
          (s.lastResults?.length ?? 0) === 3,
        25_000,
        "lobby final",
      ),
    );

    await step("ronda persistida en DB (party_festejo)", async () => {
      let data = [];
      for (let attempt = 0; attempt < 8; attempt++) {
        const res = await db
          .from("room_rounds")
          .select("game_slug, room_round_results(placement, points)")
          .eq("room_id", created.roomId)
          .eq("game_slug", "party_festejo");
        data = res.data ?? [];
        if (data.length >= 1) break;
        await new Promise((r) => setTimeout(r, 400));
      }
      assert(
        data.length === 1,
        `esperaba 1 ronda party_festejo, hay ${data.length}`,
      );
    });

    console.log("Verify Mesa Party (festejo + secreto) OK");
  } finally {
    for (const c of clients) c.close();
    await cleanup(created.roomId, nicks);
  }
}

async function main() {
  await dueloScenario();
  await torreScenario();
  await hinchadaScenario(4);
  await hinchadaScenario(5);
  await festejoScenario();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Verify Mesa Party FAIL:", error.message);
    process.exit(1);
  });
