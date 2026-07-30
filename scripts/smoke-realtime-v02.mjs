import PartySocket from "partysocket";

const app =
  process.env.SMOKE_BASE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";
const partyHost = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? "127.0.0.1:1999";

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

function makeClient(credentials) {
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
    if (message.type === "room:state") latestState = message.data;
    for (const waiter of [...waiters]) {
      if (waiter.predicate(message)) {
        waiter.resolve(message);
        clearTimeout(waiter.timer);
        waiters.splice(waiters.indexOf(waiter), 1);
      }
    }
  });

  function waitFor(predicate, timeoutMs = 15_000) {
    const existing = [...events].reverse().find(predicate);
    if (existing) return Promise.resolve(existing);
    return new Promise((resolve, reject) => {
      const waiter = {
        predicate,
        resolve,
        timer: setTimeout(() => {
          const index = waiters.indexOf(waiter);
          if (index >= 0) waiters.splice(index, 1);
          reject(new Error("timeout esperando evento PartyKit"));
        }, timeoutMs),
      };
      waiters.push(waiter);
    });
  }

  return {
    socket,
    send(payload) {
      socket.send(JSON.stringify(payload));
    },
    waitFor,
    waitState(predicate, timeoutMs) {
      return waitFor(
        (message) =>
          message.type === "room:state" &&
          (!predicate || predicate(message.data)),
        timeoutMs,
      ).then((message) => message.data);
    },
    close() {
      socket.close();
    },
    getState() {
      return latestState;
    },
  };
}

function answersFor(round) {
  if (round.gameSlug === "trivia_speed") {
    return {
      answers: round.items.map((item) => ({
        itemId: item.id,
        choiceIndex: 0,
      })),
    };
  }
  if (round.gameSlug === "either_or") {
    return {
      answers: round.items.map((item) => ({
        itemId: item.id,
        choice: "A",
      })),
    };
  }
  return {
    answerText: round.items[0]?.names?.[0] ?? "respuesta",
    answers: [
      {
        itemId: round.items[0]?.id,
        answerText: round.items[0]?.names?.[0] ?? "respuesta",
      },
    ],
  };
}

async function playRound(host, guest, gameSlug) {
  const previousRoundIndex = host.getState()?.roundIndex ?? 0;
  host.send({ type: "room.start", gameSlug });
  await host.waitState(
    (state) =>
      state.phase === "countdown" &&
      state.roundIndex > previousRoundIndex &&
      state.round?.gameSlug === gameSlug,
  );
  const playing = await host.waitState(
    (state) =>
      state.phase === "playing" &&
      state.roundIndex > previousRoundIndex &&
      state.round?.gameSlug === gameSlug,
    10_000,
  );
  assert(playing.round?.gameSlug === gameSlug, `${gameSlug} inició`);
  assert(playing.round.items.length > 0, `${gameSlug} tiene contenido`);

  host.send({ type: "round.answer", ...answersFor(playing.round) });
  guest.send({ type: "round.answer", ...answersFor(playing.round) });

  const results = await host.waitState(
    (state) =>
      state.phase === "round_results" &&
      state.roundIndex > previousRoundIndex,
    15_000,
  );
  assert(results.lastResults.length === 2, `${gameSlug}: dos resultados`);
  assert(
    results.lastResults.every((row) => [0, 1, 2, 3, 5].includes(row.points)),
    `${gameSlug}: puntos válidos`,
  );
  await host.waitState(
    (state) =>
      state.phase === "lobby" && state.roundIndex > previousRoundIndex,
    12_000,
  );
}

async function cleanup(roomId) {
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );
  await db
    .from("rooms")
    .update({ status: "finished", closed_at: new Date().toISOString() })
    .eq("id", roomId);
  await db
    .from("guest_sessions")
    .delete()
    .in("nick", ["RTAlpha", "RTBeta"]);
}

async function main() {
  console.log("== Realtime smoke v0.2 ==");
  const cookieA = await createGuest("RTAlpha");
  const cookieB = await createGuest("RTBeta");

  const createdResponse = await request("/api/rooms", {
    method: "POST",
    cookie: cookieA,
    body: { nick: "RTAlpha" },
  });
  assert(createdResponse.body.ok, "crear room realtime");
  const created = createdResponse.body.data;

  // El host se conecta ANTES de que exista el segundo jugador: así la sala ya
  // está viva cuando el invitado entra, que es el orden real de uso.
  const host = makeClient(created);
  let guest = null;

  try {
    const soloLobby = await host.waitState(
      (state) => state.phase === "lobby" && state.members.length === 1,
      20_000,
    );
    assert(soloLobby.hostMemberId === created.memberId, "creador es host");

    const joinedResponse = await request("/api/rooms/join", {
      method: "POST",
      cookie: cookieB,
      body: { code: created.code, nick: "RTBeta" },
    });
    assert(joinedResponse.body.ok, "join room realtime");
    const joined = joinedResponse.body.data;

    guest = makeClient(joined);

    // El host debe ver aparecer al invitado aunque la sala ya estuviera viva.
    const lobby = await host.waitState(
      (state) => state.phase === "lobby" && state.members.length === 2,
      20_000,
    );
    assert(
      lobby.members.some((member) => member.id === joined.memberId),
      "invitado tardío entra al estado en vivo",
    );

    const reactionPromise = guest.waitFor(
      (message) =>
        message.type === "lobby:react" &&
        message.data?.memberId === created.memberId,
    );
    host.send({ type: "lobby.react", reaction: "fire" });
    await reactionPromise;

    // Ready de ambos: cubre host (creador) e invitado tardío.
    host.send({ type: "member.ready", ready: true });
    await host.waitState(
      (state) =>
        state.members.find((member) => member.id === created.memberId)
          ?.ready === true,
    );

    guest.send({ type: "member.ready", ready: true });
    await host.waitState(
      (state) =>
        state.members.find((member) => member.id === joined.memberId)?.ready ===
        true,
    );

    await playRound(host, guest, "trivia_speed");
    await playRound(host, guest, "either_or");
    await playRound(host, guest, "club_dna");

    host.send({ type: "member.leave" });
    const finished = await guest.waitState(
      (state) => state.phase === "finished",
      10_000,
    );
    assert(finished.closedAt, "leave con uno restante cierra room");

    console.log("Realtime smoke v0.2 OK");
  } finally {
    host.close();
    guest?.close();
    await cleanup(created.roomId);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Realtime smoke v0.2 FAIL:", error.message);
    process.exit(1);
  });
