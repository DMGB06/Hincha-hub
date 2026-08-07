import { describe, expect, it, vi } from "vitest";

const from = vi.fn();
vi.mock("@/server/db/supabase", () => ({
  supabaseAdmin: { from },
}));

const { roomsStore } = await import("@/server/mesa/rooms-store");

type QueryResult = { data?: unknown; error?: unknown; count?: number };

/** Fake mínimo del query builder de Supabase: cada método encadena y el
 * objeto entero es "thenable", como el builder real. */
function makeQueryChain(result: QueryResult) {
  const chain: Record<string, unknown> = {};
  for (const method of [
    "select",
    "insert",
    "update",
    "eq",
    "is",
    "in",
    "order",
    "maybeSingle",
    "single",
  ]) {
    chain[method] = vi.fn(() => chain);
  }
  chain.then = (
    resolve: (v: QueryResult) => unknown,
    reject?: (e: unknown) => unknown,
  ) => Promise.resolve(result).then(resolve, reject);
  return chain;
}

describe("roomsStore.createRoom", () => {
  it("crea la sala y el host en el primer intento", async () => {
    from.mockImplementation((table: string) => {
      if (table === "rooms") return makeQueryChain({ error: null });
      if (table === "room_members") return makeQueryChain({ error: null });
      throw new Error(`tabla inesperada: ${table}`);
    });

    const { room, member } = await roomsStore.createRoom({
      guestId: "g1",
      nick: "Host",
    });

    expect(room.status).toBe("lobby");
    expect(room.hostMemberId).toBe(member.id);
    expect(member.guestId).toBe("g1");
    expect(member.nick).toBe("Host");
    expect(member.alive).toBe(true);
  });

  it("reintenta con otro código si el primero choca (23505) y crea con el segundo", async () => {
    let roomInsertCalls = 0;
    from.mockImplementation((table: string) => {
      if (table === "rooms") {
        roomInsertCalls += 1;
        return makeQueryChain(
          roomInsertCalls === 1
            ? { error: { code: "23505" } }
            : { error: null },
        );
      }
      if (table === "room_members") return makeQueryChain({ error: null });
      throw new Error(`tabla inesperada: ${table}`);
    });

    const { room } = await roomsStore.createRoom({ guestId: "g1", nick: "Host" });

    expect(roomInsertCalls).toBe(2);
    expect(room.status).toBe("lobby");
  });

  it("tira si los 8 intentos chocan", async () => {
    from.mockImplementation((table: string) => {
      if (table === "rooms") return makeQueryChain({ error: { code: "23505" } });
      throw new Error(`no debería llegar a ${table}`);
    });

    await expect(
      roomsStore.createRoom({ guestId: "g1", nick: "Host" }),
    ).rejects.toThrow(/código de mesa único/);
  });
});

describe("roomsStore.joinRoom", () => {
  it("miembro nuevo: inserta y devuelve la fila", async () => {
    from.mockImplementation((table: string) => {
      if (table === "room_members") {
        // 1) findActiveMemberByGuest → nadie todavía. 2) insert → ok.
        const chain = makeQueryChain({ data: null, error: null });
        (chain.maybeSingle as ReturnType<typeof vi.fn>).mockReturnValueOnce(
          Promise.resolve({ data: null, error: null }),
        );
        return chain;
      }
      throw new Error(`tabla inesperada: ${table}`);
    });

    const member = await roomsStore.joinRoom({
      roomId: "r1",
      guestId: "g2",
      nick: "Guest",
    });

    expect(member.guestId).toBe("g2");
    expect(member.nick).toBe("Guest");
    expect(member.leftAt).toBeNull();
  });

  it("miembro existente con el mismo nick: no reescribe nada, devuelve la fila existente", async () => {
    const existingRow = {
      id: "m1",
      room_id: "r1",
      guest_id: "g1",
      nick: "Host",
      joined_at: "2026-01-01T00:00:00Z",
      left_at: null,
      total_score: 30,
      alive: true,
      is_ghost: false,
    };
    from.mockImplementation((table: string) => {
      if (table === "room_members") {
        const chain = makeQueryChain({ data: existingRow, error: null });
        (chain.maybeSingle as ReturnType<typeof vi.fn>).mockReturnValue(
          Promise.resolve({ data: existingRow, error: null }),
        );
        return chain;
      }
      throw new Error(`tabla inesperada: ${table}`);
    });

    const member = await roomsStore.joinRoom({
      roomId: "r1",
      guestId: "g1",
      nick: "Host",
    });

    expect(member.totalScore).toBe(30);
    expect(from).toHaveBeenCalledTimes(1); // solo el SELECT, ningún update/insert
  });

  it("miembro existente con nick nuevo disponible: actualiza y devuelve el nick nuevo", async () => {
    const existingRow = {
      id: "m1",
      room_id: "r1",
      guest_id: "g1",
      nick: "Viejo",
      joined_at: "2026-01-01T00:00:00Z",
      left_at: null,
      total_score: 10,
      alive: true,
      is_ghost: false,
    };
    let call = 0;
    from.mockImplementation((table: string) => {
      call += 1;
      if (table === "room_members" && call === 1) {
        const chain = makeQueryChain({ data: existingRow, error: null });
        (chain.maybeSingle as ReturnType<typeof vi.fn>).mockReturnValue(
          Promise.resolve({ data: existingRow, error: null }),
        );
        return chain;
      }
      if (table === "room_members" && call === 2) {
        return makeQueryChain({ error: null }); // el UPDATE
      }
      throw new Error(`llamada inesperada #${call} a ${table}`);
    });

    const member = await roomsStore.joinRoom({
      roomId: "r1",
      guestId: "g1",
      nick: "Nuevo",
    });

    expect(member.nick).toBe("Nuevo");
    expect(member.totalScore).toBe(10);
  });

  it("miembro existente con nick nuevo tomado por otro: tira NICK_TAKEN", async () => {
    const existingRow = {
      id: "m1",
      room_id: "r1",
      guest_id: "g1",
      nick: "Viejo",
      joined_at: "2026-01-01T00:00:00Z",
      left_at: null,
      total_score: 10,
      alive: true,
      is_ghost: false,
    };
    let call = 0;
    from.mockImplementation((table: string) => {
      call += 1;
      if (table === "room_members" && call === 1) {
        const chain = makeQueryChain({ data: existingRow, error: null });
        (chain.maybeSingle as ReturnType<typeof vi.fn>).mockReturnValue(
          Promise.resolve({ data: existingRow, error: null }),
        );
        return chain;
      }
      if (table === "room_members" && call === 2) {
        return makeQueryChain({ error: { code: "23505" } }); // UPDATE choca
      }
      throw new Error(`llamada inesperada #${call} a ${table}`);
    });

    await expect(
      roomsStore.joinRoom({ roomId: "r1", guestId: "g1", nick: "Tomado" }),
    ).rejects.toMatchObject({ code: "NICK_TAKEN", status: 409 });
  });

  it("insert de miembro nuevo choca por carrera: re-chequea y devuelve la fila que ganó", async () => {
    const winnerRow = {
      id: "m2",
      room_id: "r1",
      guest_id: "g3",
      nick: "Guest",
      joined_at: "2026-01-01T00:00:00Z",
      left_at: null,
      total_score: 0,
      alive: true,
      is_ghost: false,
    };
    let call = 0;
    from.mockImplementation((table: string) => {
      call += 1;
      if (table === "room_members" && call === 1) {
        // findActiveMemberByGuest inicial: nadie.
        const chain = makeQueryChain({ data: null, error: null });
        (chain.maybeSingle as ReturnType<typeof vi.fn>).mockReturnValue(
          Promise.resolve({ data: null, error: null }),
        );
        return chain;
      }
      if (table === "room_members" && call === 2) {
        // insert choca con una fila que otra request ya insertó.
        return makeQueryChain({ error: { code: "23505" } });
      }
      if (table === "room_members" && call === 3) {
        // re-chequeo: ahora sí aparece.
        const chain = makeQueryChain({ data: winnerRow, error: null });
        (chain.maybeSingle as ReturnType<typeof vi.fn>).mockReturnValue(
          Promise.resolve({ data: winnerRow, error: null }),
        );
        return chain;
      }
      throw new Error(`llamada inesperada #${call} a ${table}`);
    });

    const member = await roomsStore.joinRoom({
      roomId: "r1",
      guestId: "g3",
      nick: "Guest",
    });

    expect(member.id).toBe("m2");
  });
});

describe("roomsStore.getRoomById / getRoomByCode", () => {
  const row = {
    id: "r1",
    code: "GOL-ABCD",
    status: "lobby",
    host_member_id: "m1",
    max_players: 8,
    created_by_guest_id: "g1",
    mode: "impostor",
    impostor_config: { clueChannel: "typed" },
  };

  it("mapea snake_case a camelCase", async () => {
    from.mockImplementation(() => {
      const chain = makeQueryChain({ data: row, error: null });
      (chain.maybeSingle as ReturnType<typeof vi.fn>).mockReturnValue(
        Promise.resolve({ data: row, error: null }),
      );
      return chain;
    });

    const room = await roomsStore.getRoomById("r1");
    expect(room).toEqual({
      id: "r1",
      code: "GOL-ABCD",
      status: "lobby",
      hostMemberId: "m1",
      maxPlayers: 8,
      createdByGuestId: "g1",
      mode: "impostor",
      impostorConfig: { clueChannel: "typed" },
    });
  });

  it("devuelve null si no existe", async () => {
    from.mockImplementation(() => {
      const chain = makeQueryChain({ data: null, error: null });
      (chain.maybeSingle as ReturnType<typeof vi.fn>).mockReturnValue(
        Promise.resolve({ data: null, error: null }),
      );
      return chain;
    });

    await expect(roomsStore.getRoomById("nope")).resolves.toBeNull();
  });

  it("getRoomByCode devuelve null para un código con formato inválido sin ni siquiera consultar la DB", async () => {
    await expect(roomsStore.getRoomByCode("no-es-un-codigo")).resolves.toBeNull();
    expect(from).not.toHaveBeenCalled();
  });
});

describe("roomsStore.persistRound", () => {
  it("suma los puntos de la ronda al total_score existente de cada miembro", async () => {
    const roundRow = { id: "round-1" };
    const currentScores = [
      { id: "m1", total_score: 20 },
      { id: "m2", total_score: 5 },
    ];
    const updateCalls: Array<{ id: string; total_score: number }> = [];

    from.mockImplementation((table: string) => {
      if (table === "room_rounds") {
        const chain = makeQueryChain({ data: roundRow, error: null });
        (chain.single as ReturnType<typeof vi.fn>).mockReturnValue(
          Promise.resolve({ data: roundRow, error: null }),
        );
        return chain;
      }
      if (table === "room_round_results") {
        return makeQueryChain({ error: null });
      }
      if (table === "room_members") {
        const chain = makeQueryChain({ data: currentScores, error: null });
        // select().in() resuelve directo vía el "then" del chain (sin single).
        const originalUpdate = chain.update as ReturnType<typeof vi.fn>;
        chain.update = vi.fn((patch: { total_score: number }) => {
          const updateChain = makeQueryChain({ error: null });
          (updateChain.eq as ReturnType<typeof vi.fn>).mockImplementation(
            (_col: string, id: string) => {
              updateCalls.push({ id, total_score: patch.total_score });
              return Promise.resolve({ error: null });
            },
          );
          return updateChain;
        });
        void originalUpdate;
        return chain;
      }
      throw new Error(`tabla inesperada: ${table}`);
    });

    await roomsStore.persistRound({
      roomId: "r1",
      roundIndex: 1,
      gameSlug: "trivia_speed",
      seed: "s",
      contentSnapshot: [],
      startedAt: "2026-01-01T00:00:00Z",
      endedAt: "2026-01-01T00:00:10Z",
      results: [
        { memberId: "m1", placement: 1, points: 5, rawScore: 500, answeredMs: 1000 },
        { memberId: "m2", placement: 2, points: 3, rawScore: 300, answeredMs: 2000 },
      ],
    });

    expect(updateCalls).toContainEqual({ id: "m1", total_score: 25 });
    expect(updateCalls).toContainEqual({ id: "m2", total_score: 8 });
  });
});
