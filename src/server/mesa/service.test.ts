import { beforeEach, describe, expect, it, vi } from "vitest";

const createRoomStore = vi.fn();
const getRoomByCode = vi.fn();
const findActiveMemberByGuest = vi.fn();
const countActiveMembers = vi.fn();
const joinRoomStore = vi.fn();

vi.mock("@/server/mesa/rooms-store", () => ({
  roomsStore: {
    createRoom: createRoomStore,
    getRoomByCode,
    findActiveMemberByGuest,
    countActiveMembers,
    joinRoom: joinRoomStore,
  },
}));

vi.mock("@/server/mesa/tokens", () => ({
  createRoomToken: vi.fn().mockResolvedValue("token-abc"),
  partyHost: vi.fn().mockReturnValue("127.0.0.1:1999"),
}));

const { createRoom, joinRoom, getRoomPreview } = await import(
  "@/server/mesa/service"
);

describe("mesa service.createRoom", () => {
  it("rechaza nick inválido antes de tocar la DB", async () => {
    await expect(createRoom("g1", "ab")).rejects.toMatchObject({
      code: "NICK_INVALID",
    });
    expect(createRoomStore).not.toHaveBeenCalled();
  });

  it("crea la sala y arma el payload de PartyKit", async () => {
    createRoomStore.mockResolvedValue({
      room: { id: "r1", code: "GOL-ABCD" },
      member: { id: "m1" },
    });

    const result = await createRoom("g1", "Host");

    expect(result).toEqual({
      roomId: "r1",
      code: "GOL-ABCD",
      memberId: "m1",
      roomToken: "token-abc",
      party: { host: "127.0.0.1:1999", room: "GOL-ABCD" },
    });
  });
});

describe("mesa service.joinRoom", () => {
  beforeEach(() => {
    findActiveMemberByGuest.mockReset();
    countActiveMembers.mockReset();
    joinRoomStore.mockReset();
  });

  it("rechaza nick inválido antes de consultar la sala", async () => {
    await expect(joinRoom("g1", "GOL-ABCD", "a")).rejects.toMatchObject({
      code: "NICK_INVALID",
    });
    expect(getRoomByCode).not.toHaveBeenCalled();
  });

  it("ROOM_NOT_FOUND si no existe o está expirada", async () => {
    getRoomByCode.mockResolvedValueOnce(null);
    await expect(joinRoom("g1", "GOL-ABCD", "Nick")).rejects.toMatchObject({
      code: "ROOM_NOT_FOUND",
      status: 404,
    });

    getRoomByCode.mockResolvedValueOnce({ status: "expired" });
    await expect(joinRoom("g1", "GOL-ABCD", "Nick")).rejects.toMatchObject({
      code: "ROOM_NOT_FOUND",
    });
  });

  it("ROOM_CLOSED si ya terminó", async () => {
    getRoomByCode.mockResolvedValue({ status: "finished" });
    await expect(joinRoom("g1", "GOL-ABCD", "Nick")).rejects.toMatchObject({
      code: "ROOM_CLOSED",
      status: 409,
    });
  });

  it("ROOM_PLAYING si ya está en curso", async () => {
    getRoomByCode.mockResolvedValue({ status: "playing" });
    await expect(joinRoom("g1", "GOL-ABCD", "Nick")).rejects.toMatchObject({
      code: "ROOM_PLAYING",
      status: 409,
    });
  });

  it("ROOM_FULL si está llena y no sos miembro todavía", async () => {
    getRoomByCode.mockResolvedValue({
      id: "r1",
      code: "GOL-ABCD",
      status: "lobby",
      maxPlayers: 4,
    });
    findActiveMemberByGuest.mockResolvedValue(null);
    countActiveMembers.mockResolvedValue(4);

    await expect(joinRoom("g1", "GOL-ABCD", "Nick")).rejects.toMatchObject({
      code: "ROOM_FULL",
      status: 409,
    });
    expect(joinRoomStore).not.toHaveBeenCalled();
  });

  it("un miembro que ya está sentado puede volver a entrar aunque la mesa esté llena", async () => {
    getRoomByCode.mockResolvedValue({
      id: "r1",
      code: "GOL-ABCD",
      status: "lobby",
      maxPlayers: 2,
    });
    findActiveMemberByGuest.mockResolvedValue({ id: "m1", guestId: "g1" });
    joinRoomStore.mockResolvedValue({ id: "m1" });

    await expect(
      joinRoom("g1", "GOL-ABCD", "Nick"),
    ).resolves.toMatchObject({ memberId: "m1" });
    // No debería ni consultar el conteo: ya sabemos que puede volver a entrar.
    expect(countActiveMembers).not.toHaveBeenCalled();
  });

  it("miembro nuevo con lugar: entra y arma el payload de PartyKit", async () => {
    getRoomByCode.mockResolvedValue({
      id: "r1",
      code: "GOL-ABCD",
      status: "lobby",
      maxPlayers: 4,
    });
    findActiveMemberByGuest.mockResolvedValue(null);
    countActiveMembers.mockResolvedValue(1);
    joinRoomStore.mockResolvedValue({ id: "m2" });

    const result = await joinRoom("g2", "GOL-ABCD", "Nick");

    expect(result).toEqual({
      roomId: "r1",
      code: "GOL-ABCD",
      memberId: "m2",
      roomToken: "token-abc",
      party: { host: "127.0.0.1:1999", room: "GOL-ABCD" },
    });
  });
});

describe("mesa service.getRoomPreview", () => {
  it("ROOM_NOT_FOUND si no existe, expiró o terminó", async () => {
    for (const value of [null, { status: "expired" }, { status: "finished" }]) {
      getRoomByCode.mockResolvedValueOnce(value);
      await expect(getRoomPreview("GOL-ABCD")).rejects.toMatchObject({
        code: "ROOM_NOT_FOUND",
        status: 404,
      });
    }
  });

  it("devuelve código, estado y ocupación", async () => {
    getRoomByCode.mockResolvedValue({
      code: "GOL-ABCD",
      status: "lobby",
      maxPlayers: 8,
      id: "r1",
    });
    countActiveMembers.mockResolvedValue(3);

    await expect(getRoomPreview("GOL-ABCD")).resolves.toEqual({
      code: "GOL-ABCD",
      status: "lobby",
      playerCount: 3,
      maxPlayers: 8,
    });
  });
});
