import { describe, expect, it } from "vitest";
import {
  EngineError,
  createEmptyRoom,
  publicRoomState,
  reduce,
  tryReact,
} from "@/domain/mesa/engine";
import { EMPTY_TTL_MS } from "@/domain/mesa/phases";

function roomWithTwo() {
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

describe("room engine", () => {
  it("create + join lobby", () => {
    const s = roomWithTwo();
    expect(s.hostMemberId).toBe("m1");
    expect(publicRoomState(s).members).toHaveLength(2);
  });

  it("rechaza nick duplicado y sala llena", () => {
    let s = roomWithTwo();
    expect(() =>
      reduce(s, {
        type: "join",
        memberId: "m3",
        guestId: "g3",
        nick: "host",
        now: 3000,
      }),
    ).toThrow(EngineError);

    s = createEmptyRoom({ roomId: "r1", code: "GOL-BBBB", maxPlayers: 2 });
    s = reduce(s, {
      type: "join",
      memberId: "a",
      guestId: "ga",
      nick: "A",
      now: 1,
    }).state;
    s = reduce(s, {
      type: "join",
      memberId: "b",
      guestId: "gb",
      nick: "B",
      now: 2,
    }).state;
    expect(() =>
      reduce(s, {
        type: "join",
        memberId: "c",
        guestId: "gc",
        nick: "C",
        now: 3,
      }),
    ).toThrowError(/llena/i);
  });

  it("host cambia el tamaño de mesa y el join respeta el nuevo límite", () => {
    let s = roomWithTwo();
    expect(s.maxPlayers).toBe(8);

    s = reduce(s, {
      type: "set_max_players",
      memberId: "m1",
      maxPlayers: 2,
      now: 3000,
    }).state;
    expect(s.maxPlayers).toBe(2);
    expect(publicRoomState(s).maxPlayers).toBe(2);

    expect(() =>
      reduce(s, {
        type: "join",
        memberId: "m3",
        guestId: "g3",
        nick: "Tercero",
        now: 4000,
      }),
    ).toThrowError(/llena/i);
  });

  it("set_max_players: rechaza no-host, rango inválido y menos sillas que sentados", () => {
    const s = roomWithTwo();

    expect(() =>
      reduce(s, {
        type: "set_max_players",
        memberId: "m2",
        maxPlayers: 6,
        now: 3000,
      }),
    ).toThrowError(/host/i);

    expect(() =>
      reduce(s, {
        type: "set_max_players",
        memberId: "m1",
        maxPlayers: 1,
        now: 3000,
      }),
    ).toThrowError(/tamaño/i);
    expect(() =>
      reduce(s, {
        type: "set_max_players",
        memberId: "m1",
        maxPlayers: 9,
        now: 3000,
      }),
    ).toThrowError(/tamaño/i);

    let s3 = createEmptyRoom({ roomId: "r2", code: "GOL-CCCC" });
    for (const [id, nick] of [
      ["a", "A"],
      ["b", "B"],
      ["c", "C"],
    ] as const) {
      s3 = reduce(s3, {
        type: "join",
        memberId: id,
        guestId: `g${id}`,
        nick,
        now: 1,
      }).state;
    }
    expect(() =>
      reduce(s3, {
        type: "set_max_players",
        memberId: "a",
        maxPlayers: 2,
        now: 2,
      }),
    ).toThrowError(/sentados/i);
  });

  it("set_max_players: solo en lobby", () => {
    let s = roomWithTwo();
    s = reduce(s, {
      type: "start",
      memberId: "m1",
      gameSlug: "trivia_speed",
      seed: "seed",
      publicItems: [{ id: "1" }],
      durationMs: 10_000,
      now: 5000,
    }).state;
    expect(() =>
      reduce(s, {
        type: "set_max_players",
        memberId: "m1",
        maxPlayers: 6,
        now: 6000,
      }),
    ).toThrowError(/lobby/i);
  });

  it("host inicia countdown → playing → results con 5/3", () => {
    let s = roomWithTwo();
    s = reduce(s, {
      type: "start",
      memberId: "m1",
      gameSlug: "trivia_speed",
      seed: "seed",
      publicItems: [{ id: "1" }],
      durationMs: 10_000,
      now: 5000,
    }).state;
    expect(s.phase).toBe("countdown");

    s = reduce(s, { type: "tick", now: s.countdownEndsAt! }).state;
    expect(s.phase).toBe("playing");

    s = reduce(s, {
      type: "answer",
      memberId: "m1",
      rawScore: 200,
      answeredMs: 1000,
      now: s.round!.startedAt + 1000,
    }).state;
    expect(s.phase).toBe("playing");

    const ended = reduce(s, {
      type: "answer",
      memberId: "m2",
      rawScore: 50,
      answeredMs: 2000,
      now: s.round!.startedAt + 2000,
    });
    expect(ended.state.phase).toBe("round_results");
    expect(ended.state.lastResults.find((r) => r.memberId === "m1")?.points).toBe(
      5,
    );
    expect(ended.state.lastResults.find((r) => r.memberId === "m2")?.points).toBe(
      3,
    );
    expect(ended.effects.some((e) => e.type === "round_persisted")).toBe(true);
  });

  it("timeout asigna 0 al que no respondió", () => {
    let s = roomWithTwo();
    s = reduce(s, {
      type: "start",
      memberId: "m1",
      gameSlug: "either_or",
      seed: "s",
      publicItems: [{ id: "x" }],
      durationMs: 5_000,
      now: 1000,
    }).state;
    s = reduce(s, { type: "tick", now: s.countdownEndsAt! }).state;
    s = reduce(s, {
      type: "answer",
      memberId: "m1",
      rawScore: 100,
      answeredMs: 500,
      now: s.round!.startedAt + 500,
    }).state;
    const ended = reduce(s, { type: "timeout", now: s.round!.endsAt });
    expect(ended.state.lastResults.find((r) => r.memberId === "m2")?.points).toBe(
      0,
    );
  });

  it("leave transfiere host y cierra si queda 1", () => {
    let s = roomWithTwo();
    s = reduce(s, {
      type: "join",
      memberId: "m3",
      guestId: "g3",
      nick: "Tercero",
      now: 3000,
    }).state;
    s = reduce(s, { type: "leave", memberId: "m1", now: 4000 }).state;
    expect(s.hostMemberId).toBe("m2");

    s = reduce(s, { type: "leave", memberId: "m2", now: 5000 }).state;
    expect(s.phase).toBe("finished");
  });

  it("no join en playing; not host no start", () => {
    let s = roomWithTwo();
    s = reduce(s, {
      type: "start",
      memberId: "m1",
      gameSlug: "trivia_speed",
      seed: "s",
      publicItems: [{ id: "1" }],
      durationMs: 5000,
      now: 1000,
    }).state;
    expect(() =>
      reduce(s, {
        type: "join",
        memberId: "m9",
        guestId: "g9",
        nick: "Late",
        now: 1500,
      }),
    ).toThrowError(/jugando/i);

    s = roomWithTwo();
    expect(() =>
      reduce(s, {
        type: "start",
        memberId: "m2",
        gameSlug: "trivia_speed",
        seed: "s",
        publicItems: [{ id: "1" }],
        durationMs: 5000,
        now: 1000,
      }),
    ).toThrowError(/host/i);
  });

  it("rechaza doble answer y too late", () => {
    let s = roomWithTwo();
    s = reduce(s, {
      type: "start",
      memberId: "m1",
      gameSlug: "trivia_speed",
      seed: "s",
      publicItems: [{ id: "1" }],
      durationMs: 1000,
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
    expect(() =>
      reduce(s, {
        type: "answer",
        memberId: "m1",
        rawScore: 20,
        answeredMs: 20,
        now: s.round!.startedAt + 20,
      }),
    ).toThrowError(/Ya respondiste/i);
    expect(() =>
      reduce(s, {
        type: "answer",
        memberId: "m2",
        rawScore: 1,
        answeredMs: 1,
        now: s.round!.endsAt + 5000,
      }),
    ).toThrowError(/tiempo/i);
  });

  it("disconnect del host reasigna el host a otro miembro conectado", () => {
    let s = roomWithTwo();
    s = reduce(s, {
      type: "join",
      memberId: "m3",
      guestId: "g3",
      nick: "Tercero",
      now: 3000,
    }).state;
    expect(s.hostMemberId).toBe("m1");

    s = reduce(s, { type: "disconnect", memberId: "m1", now: 4000 }).state;
    expect(s.hostMemberId).toBe("m2");

    // El nuevo host puede actuar como host (no tira NOT_HOST).
    s = reduce(s, {
      type: "select_game",
      memberId: "m2",
      gameSlug: "trivia_speed",
      now: 5000,
    }).state;
    expect(s.selectedGame).toBe("trivia_speed");
  });

  it("TTL vacía cierra la mesa", () => {
    let s = roomWithTwo();
    s = reduce(s, { type: "disconnect", memberId: "m1", now: 10_000 }).state;
    s = reduce(s, { type: "disconnect", memberId: "m2", now: 10_000 }).state;
    expect(s.emptySince).toBe(10_000);
    s = reduce(s, { type: "tick", now: 10_000 + EMPTY_TTL_MS }).state;
    expect(s.phase).toBe("finished");
  });

  it("reacciones efímeras no mutan estado", () => {
    const s = roomWithTwo();
    const effect = tryReact(s, "m1", "fire", 123);
    expect(effect).toEqual({
      type: "reaction",
      memberId: "m1",
      reaction: "fire",
      at: 123,
    });
    expect(() => tryReact(s, "m1", "nope", 1)).toThrow(EngineError);
  });
});
