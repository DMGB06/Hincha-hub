import { validateNick } from "@/domain/nick";
import { ApiError } from "@/lib/api";
import { createRoomToken, partyHost } from "@/server/mesa/tokens";
import { roomsStore } from "@/server/mesa/rooms-store";

function partyPayload(code: string) {
  return {
    host: partyHost(),
    room: code,
  };
}

export async function createRoom(guestId: string, nickRaw: string) {
  const nick = validateNick(nickRaw);
  if (!nick.ok) throw new ApiError("NICK_INVALID", nick.reason, 400);

  const { room, member } = await roomsStore.createRoom({
    guestId,
    nick: nick.nick,
  });

  const roomToken = await createRoomToken({
    roomId: room.id,
    memberId: member.id,
    guestId,
    code: room.code,
  });

  return {
    roomId: room.id,
    code: room.code,
    memberId: member.id,
    roomToken,
    party: partyPayload(room.code),
  };
}

export async function joinRoom(
  guestId: string,
  codeRaw: string,
  nickRaw: string,
) {
  const nick = validateNick(nickRaw);
  if (!nick.ok) throw new ApiError("NICK_INVALID", nick.reason, 400);

  const room = await roomsStore.getRoomByCode(codeRaw);
  if (!room || room.status === "expired") {
    throw new ApiError("ROOM_NOT_FOUND", "No encontramos esa mesa.", 404);
  }
  if (room.status === "finished") {
    throw new ApiError("ROOM_CLOSED", "La mesa ya cerró.", 409);
  }
  if (room.status === "playing") {
    throw new ApiError("ROOM_PLAYING", "La mesa ya está jugando.", 409);
  }

  const existing = await roomsStore.findActiveMemberByGuest(room.id, guestId);
  if (!existing) {
    const count = await roomsStore.countActiveMembers(room.id);
    if (count >= room.maxPlayers) {
      throw new ApiError("ROOM_FULL", "La mesa está llena.", 409);
    }
  }

  const member = await roomsStore.joinRoom({
    roomId: room.id,
    guestId,
    nick: nick.nick,
  });

  const roomToken = await createRoomToken({
    roomId: room.id,
    memberId: member.id,
    guestId,
    code: room.code,
  });

  return {
    roomId: room.id,
    code: room.code,
    memberId: member.id,
    roomToken,
    party: partyPayload(room.code),
  };
}

export async function getRoomPreview(codeRaw: string) {
  const room = await roomsStore.getRoomByCode(codeRaw);
  if (!room || room.status === "expired" || room.status === "finished") {
    throw new ApiError("ROOM_NOT_FOUND", "No encontramos esa mesa.", 404);
  }
  const playerCount = await roomsStore.countActiveMembers(room.id);
  return {
    code: room.code,
    status: room.status,
    playerCount,
    maxPlayers: room.maxPlayers,
  };
}
