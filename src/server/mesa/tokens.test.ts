import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { createRoomToken, verifyRoomToken } from "@/server/mesa/tokens";
import {
  signRoomToken,
  verifyRoomToken as verifyWithSecret,
} from "@/domain/mesa/room-token";

const SECRET = "unit-test-room-secret";

const payload = {
  roomId: "r1",
  memberId: "m1",
  guestId: "g1",
  code: "GOL-TEST",
};

describe("room tokens", () => {
  beforeEach(() => {
    process.env.ROOM_TOKEN_SECRET = SECRET;
  });
  afterEach(() => {
    delete process.env.ROOM_TOKEN_SECRET;
  });

  it("firma y verifica", async () => {
    const token = await createRoomToken(payload);
    const decoded = await verifyRoomToken(token);
    expect(decoded?.memberId).toBe("m1");
    expect(decoded?.code).toBe("GOL-TEST");
  });

  it("rechaza token alterado", async () => {
    const token = await createRoomToken(payload);
    await expect(verifyRoomToken(`${token}x`)).resolves.toBeNull();
  });

  it("rechaza token firmado con otro secreto", async () => {
    const token = await signRoomToken("otro-secreto", payload);
    await expect(verifyRoomToken(token)).resolves.toBeNull();
  });

  it("rechaza token expirado", async () => {
    const token = await createRoomToken(payload, -1);
    await expect(verifyRoomToken(token)).resolves.toBeNull();
  });

  it("el token de la app se verifica con el secreto crudo (PartyKit)", async () => {
    const token = await createRoomToken(payload);
    const decoded = await verifyWithSecret(SECRET, token);
    expect(decoded?.roomId).toBe("r1");
  });
});
