import { afterEach, describe, expect, it, vi } from "vitest";
import type * as Party from "partykit/server";
import MesaServer from "./mesa";
import { createEmptyRoom, reduce } from "../src/domain/mesa/engine";

const { verifyRoomToken } = vi.hoisted(() => ({ verifyRoomToken: vi.fn() }));
vi.mock("../src/domain/mesa/room-token", () => ({ verifyRoomToken }));

function fakeRoom() {
  const raw = {
    id: "GOL-AAAA",
    env: { NEXT_PUBLIC_APP_URL: "http://localhost:3000" },
    storage: { setAlarm: vi.fn() },
    broadcast: vi.fn(),
    getConnections: () => [],
  };
  return { raw, room: raw as unknown as Party.Room };
}

function fakeConnection(memberId: string, guestId: string): Party.Connection {
  return {
    id: `conn-${memberId}`,
    state: { memberId, guestId },
    send: vi.fn(),
  } as unknown as Party.Connection;
}

function jsonResponse(data: unknown): Response {
  return { text: async () => JSON.stringify({ ok: true, data }) } as unknown as Response;
}

function lobbyWithTwo() {
  let s = createEmptyRoom({ roomId: "r1", code: "GOL-AAAA" });
  s = reduce(s, {
    type: "join",
    memberId: "m1",
    guestId: "g1",
    nick: "Host",
    now: 1000,
  }).state;
  s = reduce(s, {
    type: "join",
    memberId: "m2",
    guestId: "g2",
    nick: "Guest",
    now: 2000,
  }).state;
  return s;
}

describe("MesaServer room.start race", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("no corrompe privateItems de la ronda activa cuando dos room.start se cruzan", async () => {
    const server = new MesaServer(fakeRoom().room);
    server.state = lobbyWithTwo();
    const sender = fakeConnection("m1", "g1");

    const roundA = {
      seed: "seedA",
      durationMs: 5_000,
      publicItems: [{ id: "pubA" }],
      privateItems: [{ id: "privA" }],
    };
    const roundB = {
      seed: "seedB",
      durationMs: 9_000,
      publicItems: [{ id: "pubB" }],
      privateItems: [{ id: "privB" }],
    };

    let prepareCalls = 0;
    let resolveA!: (r: Response) => void;
    let resolveB!: (r: Response) => void;
    const prepareA = new Promise<Response>((r) => (resolveA = r));
    const prepareB = new Promise<Response>((r) => (resolveB = r));

    global.fetch = vi.fn((_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}"));
      if (body.action === "prepare_round") {
        prepareCalls += 1;
        return prepareCalls === 1 ? prepareA : prepareB;
      }
      return Promise.resolve(jsonResponse({}));
    }) as unknown as typeof fetch;

    const msg = JSON.stringify({ type: "room.start", gameSlug: "trivia_speed" });
    const p1 = server.onMessage(msg, sender);
    const p2 = server.onMessage(msg, sender);

    resolveA(jsonResponse(roundA));
    await p1;
    resolveB(jsonResponse(roundB));
    await p2;

    expect(server.state?.round?.seed).toBe("seedA");
    expect(server.privateItems).toEqual(roundA.privateItems);
  });

  it("no corrompe partyPrivate cuando dos party.start se cruzan", async () => {
    const server = new MesaServer(fakeRoom().room);
    server.state = lobbyWithTwo();
    const sender = fakeConnection("m1", "g1");

    const partyA = {
      seed: "seedA",
      durationMs: 5_000,
      publicItems: [{ id: "q-a", correctIndex: 0, options: ["x", "y"] }],
      privateItems: [{ id: "q-a", correctIndex: 0 }],
    };
    const partyB = {
      seed: "seedB",
      durationMs: 9_000,
      publicItems: [{ id: "q-b", correctIndex: 0, options: ["x", "y"] }],
      privateItems: [{ id: "q-b", correctIndex: 0 }],
    };

    let prepareCalls = 0;
    let resolveA!: (r: Response) => void;
    let resolveB!: (r: Response) => void;
    const prepareA = new Promise<Response>((r) => (resolveA = r));
    const prepareB = new Promise<Response>((r) => (resolveB = r));

    global.fetch = vi.fn((_url: unknown, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? "{}"));
      if (body.action === "prepare_round") {
        prepareCalls += 1;
        return prepareCalls === 1 ? prepareA : prepareB;
      }
      return Promise.resolve(jsonResponse({}));
    }) as unknown as typeof fetch;

    const msg = JSON.stringify({ type: "party.start", kind: "duelo" });
    const p1 = server.onMessage(msg, sender);
    const p2 = server.onMessage(msg, sender);

    resolveA(jsonResponse(partyA));
    await p1;
    resolveB(jsonResponse(partyB));
    await p2;

    expect(server.state?.party?.seed).toBe("seedA");
    expect(server.partyPrivate.has("q-a")).toBe(true);
    expect(server.partyPrivate.has("q-b")).toBe(false);
  });
});

describe("MesaServer no se congela cuando la API interna falla", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  function roundResultsState() {
    let s = lobbyWithTwo();
    s = reduce(s, {
      type: "start",
      memberId: "m1",
      gameSlug: "trivia_speed",
      seed: "s",
      publicItems: [{ id: "1" }],
      durationMs: 1_000,
      now: 0,
    }).state;
    s = reduce(s, { type: "tick", now: s.countdownEndsAt! }).state;
    s = reduce(s, {
      type: "answer",
      memberId: "m1",
      rawScore: 10,
      answeredMs: 10,
      now: s.round!.startedAt + 10,
    }).state;
    s = reduce(s, {
      type: "answer",
      memberId: "m2",
      rawScore: 5,
      answeredMs: 20,
      now: s.round!.startedAt + 20,
    }).state;
    return s; // phase: round_results, resultsEndsAt en el pasado (timestamps chicos)
  }

  it("handleEffects reprograma la alarma aunque falle la persistencia", async () => {
    const { raw, room } = fakeRoom();
    const server = new MesaServer(room);
    server.state = roundResultsState();

    global.fetch = vi.fn(() => Promise.reject(new Error("network down")));

    await server.handleEffects([
      {
        type: "round_persisted",
        results: [],
        round: {
          index: 1,
          gameSlug: "trivia_speed",
          seed: "s",
          publicItems: [],
          startedAt: 0,
          endsAt: 1000,
          answers: {},
        },
      },
    ]);

    expect(raw.storage.setAlarm).toHaveBeenCalled();
  });

  it("onAlarm no revienta ni deja de emitir el nuevo estado si falla la API interna", async () => {
    const { raw, room } = fakeRoom();
    const server = new MesaServer(room);
    server.state = roundResultsState();

    global.fetch = vi.fn(() => Promise.reject(new Error("network down")));

    await server.onAlarm();

    expect(server.state?.phase).toBe("lobby");
    expect(raw.broadcast).toHaveBeenCalled();
  });

  it("member.leave no revienta ni deja de emitir el nuevo estado si falla la API interna", async () => {
    const { raw, room } = fakeRoom();
    const server = new MesaServer(room);
    let s = lobbyWithTwo();
    s = reduce(s, {
      type: "join",
      memberId: "m3",
      guestId: "g3",
      nick: "Tercero",
      now: 3000,
    }).state;
    server.state = s;
    const sender = fakeConnection("m1", "g1");

    global.fetch = vi.fn(() => Promise.reject(new Error("network down")));

    await server.onMessage(JSON.stringify({ type: "member.leave" }), sender);

    expect(server.state?.members.find((m) => m.id === "m1")?.leftAt).toBeDefined();
    expect(raw.broadcast).toHaveBeenCalled();
  });
});

describe("MesaServer onConnect con dos pestañas del mismo miembro", () => {
  afterEach(() => {
    verifyRoomToken.mockReset();
  });

  // kickDuplicateTabs() y la asignación de conn.state corren sin ningún
  // await entre medio (mesa.ts, dentro de onConnect): eso las vuelve
  // atómicas respecto de otras conexiones en curso, así que no importa en
  // qué orden resuelva verifyRoomToken para cada pestaña — exactamente una
  // de las dos termina cerrada. Este test fija ese invariante: si alguien
  // en el futuro mete un await entre esas dos líneas, se rompe acá.
  it("nunca deja las dos conexiones vivas ni cierra las dos", async () => {
    let s = lobbyWithTwo();
    const connections: Array<{
      id: string;
      state?: { memberId: string; guestId: string };
      send: ReturnType<typeof vi.fn>;
      close: ReturnType<typeof vi.fn>;
    }> = [];
    const raw = {
      id: "GOL-AAAA",
      env: {
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        ROOM_TOKEN_SECRET: "s3cret-32-chars-minimum-aaaaaaaa",
      },
      storage: { setAlarm: vi.fn() },
      broadcast: vi.fn(),
      getConnections: () => connections,
    };
    const room = raw as unknown as Party.Room;
    const server = new MesaServer(room);
    server.state = s;

    function makeConn(id: string) {
      const c = { id, send: vi.fn(), close: vi.fn() } as {
        id: string;
        state?: { memberId: string; guestId: string };
        send: ReturnType<typeof vi.fn>;
        close: ReturnType<typeof vi.fn>;
      };
      connections.push(c);
      return c;
    }
    const connA = makeConn("tab-a");
    const connB = makeConn("tab-b");

    let resolveA!: (v: unknown) => void;
    let resolveB!: (v: unknown) => void;
    const tokenA = new Promise((r) => (resolveA = r));
    const tokenB = new Promise((r) => (resolveB = r));
    let call = 0;
    verifyRoomToken.mockImplementation(() => {
      call += 1;
      return call === 1 ? tokenA : tokenB;
    });

    const payload = {
      roomId: "r1",
      memberId: "m1",
      guestId: "g1",
      code: "GOL-AAAA",
      exp: 9_999_999_999,
    };
    const ctxFor = (token: string) =>
      ({
        request: new Request(`http://localhost/parties/mesa/GOL-AAAA?token=${token}`),
      }) as unknown as Party.ConnectionContext;

    const pA = server.onConnect(connA as unknown as Party.Connection, ctxFor("a"));
    const pB = server.onConnect(connB as unknown as Party.Connection, ctxFor("b"));

    // A gana la carrera de verifyRoomToken (orden "normal").
    resolveA(payload);
    resolveB(payload);
    await Promise.all([pA, pB]);

    const totalCloses = connA.close.mock.calls.length + connB.close.mock.calls.length;
    expect(totalCloses).toBe(1);
  });
});

describe("MesaServer hidratación concurrente (ensureState / ensureMember)", () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("ensureState no pisa el estado si dos llamadas concurrentes cargan la sala antes de que ninguna termine", async () => {
    const server = new MesaServer(fakeRoom().room);
    expect(server.state).toBeNull();

    let resolve1!: (r: Response) => void;
    let resolve2!: (r: Response) => void;
    const call1 = new Promise<Response>((r) => (resolve1 = r));
    const call2 = new Promise<Response>((r) => (resolve2 = r));
    let calls = 0;
    global.fetch = vi.fn(() => {
      calls += 1;
      return calls === 1 ? call1 : call2;
    }) as unknown as typeof fetch;

    const roomRow = { id: "r1", code: "GOL-AAAA", maxPlayers: 8 };
    const loadedX = {
      room: roomRow,
      members: [
        {
          id: "x",
          guestId: "gx",
          nick: "X",
          joinedAt: new Date(1000).toISOString(),
          totalScore: 0,
        },
      ],
    };
    const loadedY = {
      room: roomRow,
      members: [
        {
          id: "y",
          guestId: "gy",
          nick: "Y",
          joinedAt: new Date(2000).toISOString(),
          totalScore: 0,
        },
      ],
    };

    // Dos conexiones piden ensureState() casi al mismo tiempo, antes de que
    // this.state exista: las dos pasan el "if (this.state) return" y las
    // dos disparan su propio load_room.
    const p1 = server.ensureState({ roomId: "r1", code: "GOL-AAAA" });
    const p2 = server.ensureState({ roomId: "r1", code: "GOL-AAAA" });

    resolve1(jsonResponse(loadedX));
    await p1;
    // En este punto la sala ya tiene a X. Si la segunda llamada pisa
    // this.state en vez de ignorar el trabajo ya hecho, X desaparece.
    expect(server.state?.members.map((m) => m.id)).toEqual(["x"]);

    resolve2(jsonResponse(loadedY));
    await p2;

    expect(server.state?.members.map((m) => m.id)).toEqual(["x"]);
  });

  it("ensureMember no rechaza la segunda pestaña de un miembro que todavía no está en memoria", async () => {
    const server = new MesaServer(fakeRoom().room);
    server.state = createEmptyRoom({ roomId: "r1", code: "GOL-AAAA" });

    let resolve1!: (r: Response) => void;
    let resolve2!: (r: Response) => void;
    const call1 = new Promise<Response>((r) => (resolve1 = r));
    const call2 = new Promise<Response>((r) => (resolve2 = r));
    let calls = 0;
    global.fetch = vi.fn(() => {
      calls += 1;
      return calls === 1 ? call1 : call2;
    }) as unknown as typeof fetch;

    const row = {
      id: "m1",
      guestId: "g1",
      nick: "M1",
      joinedAt: new Date(1000).toISOString(),
      totalScore: 0,
    };
    const loaded = { members: [row] };

    // Dos pestañas del mismo miembro, todavía no conocido en memoria,
    // conectan casi al mismo tiempo.
    const p1 = server.ensureMember({ roomId: "r1", memberId: "m1" });
    const p2 = server.ensureMember({ roomId: "r1", memberId: "m1" });

    resolve1(jsonResponse(loaded));
    resolve2(jsonResponse(loaded));

    await expect(p1).resolves.toBeUndefined();
    await expect(p2).resolves.toBeUndefined();

    expect(
      server.state?.members.filter((m) => m.id === "m1" && !m.leftAt),
    ).toHaveLength(1);
  });
});
