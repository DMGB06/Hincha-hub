import {
  ROOM_TOKEN_TTL_SEC,
  signRoomToken,
  verifyRoomToken as verify,
  type RoomTokenPayload,
} from "@/domain/mesa/room-token";

export type { RoomTokenPayload };

function secret(): string {
  const value = process.env.ROOM_TOKEN_SECRET?.trim();
  if (!value) throw new Error("Falta la variable ROOM_TOKEN_SECRET.");
  return value;
}

export function createRoomToken(
  payload: Omit<RoomTokenPayload, "exp">,
  ttlSec: number = ROOM_TOKEN_TTL_SEC,
): Promise<string> {
  return signRoomToken(secret(), payload, ttlSec);
}

export function verifyRoomToken(
  token: string,
): Promise<RoomTokenPayload | null> {
  return verify(secret(), token);
}

export function partyHost(): string {
  return process.env.NEXT_PUBLIC_PARTYKIT_HOST?.trim() || "127.0.0.1:1999";
}
