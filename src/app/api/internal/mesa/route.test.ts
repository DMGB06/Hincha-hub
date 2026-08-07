import { describe, expect, it, vi } from "vitest";

const assertInternalRequest = vi.fn();
const getConsignasPool = vi.fn();
const setMaxPlayers = vi.fn();

vi.mock("@/server/internal-secret", () => ({ assertInternalRequest }));
vi.mock("@/server/store", () => ({
  store: { getConsignasPool },
}));
vi.mock("@/server/mesa/rooms-store", () => ({
  roomsStore: { setMaxPlayers },
}));

const { POST } = await import("@/app/api/internal/mesa/route");

function postRaw(bodyJson: string) {
  return POST(
    new Request("http://localhost/api/internal/mesa", {
      method: "POST",
      body: bodyJson,
    }),
  );
}

describe("POST /api/internal/mesa - prepare_consignas", () => {
  it("un count no numérico no debe devolver una lista vacía en silencio", async () => {
    const pool = [
      { id: "c1", consigna: "A", distractoras: ["x", "y", "z"] },
      { id: "c2", consigna: "B", distractoras: ["x", "y", "z"] },
      { id: "c3", consigna: "C", distractoras: ["x", "y", "z"] },
      { id: "c4", consigna: "D", distractoras: ["x", "y", "z"] },
      { id: "c5", consigna: "E", distractoras: ["x", "y", "z"] },
    ];
    getConsignasPool.mockResolvedValue(pool);

    const res = await postRaw(
      JSON.stringify({ action: "prepare_consignas", count: "oops" }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    // Con count inválido, debería caer al default (4) en vez de devolver [].
    expect(body.data.consignas.length).toBeGreaterThan(0);
  });
});

describe("POST /api/internal/mesa - set_max_players", () => {
  it("rechaza un maxPlayers fuera del rango válido (2-8) en vez de guardarlo", async () => {
    const res = await postRaw(
      JSON.stringify({ action: "set_max_players", roomId: "r1", maxPlayers: -5 }),
    );

    expect(res.status).toBe(400);
    expect(setMaxPlayers).not.toHaveBeenCalled();
  });

  it("rechaza un maxPlayers no entero (ej. 2.5)", async () => {
    const res = await postRaw(
      JSON.stringify({ action: "set_max_players", roomId: "r1", maxPlayers: 2.5 }),
    );

    expect(res.status).toBe(400);
    expect(setMaxPlayers).not.toHaveBeenCalled();
  });

  it("acepta un maxPlayers válido", async () => {
    setMaxPlayers.mockResolvedValue(undefined);
    const res = await postRaw(
      JSON.stringify({ action: "set_max_players", roomId: "r1", maxPlayers: 6 }),
    );

    expect(res.status).toBe(200);
    expect(setMaxPlayers).toHaveBeenCalledWith("r1", 6);
  });
});
