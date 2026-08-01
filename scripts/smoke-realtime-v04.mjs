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
  let privateData = null;
  const socket = new PartySocket({
    host: partyHost.includes("://") ? partyHost : `http://${partyHost}`,
    room: credentials.code,
    query: { token: credentials.roomToken },
  });

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    events.push(message);
    if (message.type === "error") {
      console.error(
        `\n  [ws error ${credentials.memberId.slice(0, 8)}]`,
        message.error?.code,
        message.error?.message,
      );
    }
    if (message.type === "room:state") {
      latestState = message.data;
      assert(
        !("impostorMemberId" in (message.data ?? {})),
        "AB-11: room:state no debe incluir impostorMemberId",
      );
      if (message.data.phase !== "finished") {
        assert(
          message.data.secretWord == null,
          "AB-11: secretWord no debe aparecer antes de finished",
        );
        for (const member of message.data?.members ?? []) {
          assert(
            member.role === undefined,
            "AB-11: role no debe aparecer antes de finished",
          );
        }
      }
    }
    if (message.type === "player:private") {
      privateData = message.data;
    }
    for (const waiter of [...waiters]) {
      if (waiter.predicate(message)) {
        waiter.resolve(message);
        clearTimeout(waiter.timer);
        waiters.splice(waiters.indexOf(waiter), 1);
      }
    }
  });

  function waitFor(predicate, timeoutMs = 20_000) {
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
    memberId: credentials.memberId,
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
    getPrivate() {
      return privateData;
    },
    getState() {
      return latestState;
    },
    close() {
      socket.close();
    },
  };
}

async function cleanup(roomId, nicks) {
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
  await db.from("guest_sessions").delete().in("nick", nicks);
}

async function main() {
  console.log("== Realtime smoke v0.4 Impostor ==");
  const nicks = ["ImpA", "ImpB", "ImpC"];
  const cookies = await Promise.all(nicks.map((nick) => createGuest(nick)));

  const createdResponse = await request("/api/rooms", {
    method: "POST",
    cookie: cookies[0],
    body: { nick: nicks[0] },
  });
  assert(createdResponse.body.ok, "crear room impostor");
  const created = createdResponse.body.data;

  const host = makeClient(created);
  let p2 = null;
  let p3 = null;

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

  try {
    await step("lobby host", () =>
      host.waitState(
        (state) => state.phase === "lobby" && state.members.length === 1,
        20_000,
      ),
    );

    const join2 = await request("/api/rooms/join", {
      method: "POST",
      cookie: cookies[1],
      body: { code: created.code, nick: nicks[1] },
    });
    assert(join2.body.ok, "join p2");
    p2 = makeClient(join2.body.data);

    const join3 = await request("/api/rooms/join", {
      method: "POST",
      cookie: cookies[2],
      body: { code: created.code, nick: nicks[2] },
    });
    assert(join3.body.ok, "join p3");
    p3 = makeClient(join3.body.data);

    await step("3 jugadores", () =>
      host.waitState(
        (state) => state.phase === "lobby" && state.members.length === 3,
        20_000,
      ),
    );

    host.send({
      type: "room.set_mode",
      mode: "impostor",
      clueChannel: "typed",
    });
    await step("set_mode impostor", () =>
      host.waitState(
        (state) =>
          state.mode === "impostor" &&
          state.impostorConfig?.clueChannel === "typed",
        10_000,
      ),
    );

    host.send({ type: "impostor.start" });
    await step("roles privados", () =>
      Promise.all([
        host.waitFor((m) => m.type === "player:private" && m.data?.myRole),
        p2.waitFor((m) => m.type === "player:private" && m.data?.myRole),
        p3.waitFor((m) => m.type === "player:private" && m.data?.myRole),
      ]),
    );

    const clients = [host, p2, p3];
    const roles = clients.map((c) => ({
      id: c.memberId,
      role: c.getPrivate()?.myRole,
      word: c.getPrivate()?.word,
    }));
    const impostors = roles.filter((r) => r.role === "impostor");
    const crew = roles.filter((r) => r.role === "crew");
    assert(impostors.length === 1, "exactamente 1 Impostor");
    assert(crew.length === 2, "dos informados");
    assert(!impostors[0].word, "Impostor no recibe palabra");
    assert(
      crew.every((c) => typeof c.word === "string" && c.word.length > 0),
      "crew recibe palabra",
    );
    assert(crew[0].word === crew[1].word, "misma palabra para informados");

    await step("clue_turns", () =>
      host.waitState((state) => state.phase === "clue_turns", 15_000),
    );

    for (let i = 0; i < 3; i++) {
      await step(`pista ${i + 1}`, async () => {
        const state = await host.waitState(
          (s) =>
            s.phase === "clue_turns" &&
            s.currentTurnMemberId &&
            (s.clues?.length ?? 0) === i,
          15_000,
        );
        const currentId = state.currentTurnMemberId;
        const speaker = clients.find((c) => c.memberId === currentId);
        assert(speaker, "hay jugador de turno");
        speaker.send({
          type: "impostor.submit_clue",
          text: `pista-${i + 1}`,
        });
        if (i < 2) {
          await host.waitState(
            (s) =>
              s.phase === "clue_turns" &&
              (s.clues?.length ?? 0) === i + 1 &&
              s.currentTurnMemberId !== currentId,
            10_000,
          );
        } else {
          await host.waitState(
            (s) =>
              s.phase === "discussion" && (s.clues?.length ?? 0) === 3,
            10_000,
          );
        }
      });
    }

    await step("voting", () =>
      host.waitState((state) => state.phase === "voting", 60_000),
    );

    const impostorId = impostors[0].id;
    for (const client of clients) {
      if (client.memberId === impostorId) {
        client.send({ type: "impostor.vote", target: "SKIP" });
      } else {
        client.send({ type: "impostor.vote", target: impostorId });
      }
    }

    await step("final_guess", () =>
      host.waitState((state) => state.phase === "final_guess", 20_000),
    );

    const impostorClient = clients.find((c) => c.memberId === impostorId);
    impostorClient.send({
      type: "impostor.final_guess",
      guess: "palabra-incorrecta-xyz",
    });

    const finished = await step("finished crew", () =>
      host.waitState(
        (state) => state.phase === "finished" && state.factionWinner === "crew",
        15_000,
      ),
    );
    assert(finished.factionWinner === "crew", "DoD: guess fallido ⇒ grupo");
    assert(finished.secretWord, "reveal final de palabra");
    const impostorMember = finished.members.find((m) => m.id === impostorId);
    assert(impostorMember?.role === "impostor", "reveal rol impostor");

    console.log("Realtime smoke v0.4 Impostor OK");
  } finally {
    host.close();
    p2?.close();
    p3?.close();
    await cleanup(created.roomId, nicks);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Realtime smoke v0.4 FAIL:", error.message);
    process.exit(1);
  });
