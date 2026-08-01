import { randomUUID } from "crypto";
import { generateRoomCode, normalizeRoomCode, isValidRoomCode } from "@/domain/mesa/code";
import { MAX_PLAYERS } from "@/domain/mesa/phases";
import { ApiError } from "@/lib/api";
import { parseStoredAvatarLook } from "@/lib/avatar/resolveLook";
import { supabaseAdmin } from "@/server/db/supabase";
import type { PlacementResult } from "@/domain/mesa/scoring";
import type { AvatarLook } from "@/domain/avatar";

function databaseError(operation: string, error: unknown): never {
  console.error(`[supabase:${operation}]`, error);
  throw new Error("No se pudo acceder a la base de datos.");
}

export type RoomRow = {
  id: string;
  code: string;
  status: string;
  hostMemberId: string | null;
  maxPlayers: number;
  createdByGuestId: string | null;
  mode?: "classic" | "impostor";
  impostorConfig?: {
    clueChannel: "spoken" | "typed";
    hintMode?: "categoria" | "sin_pista";
  } | null;
};

export type RoomMemberRow = {
  id: string;
  roomId: string;
  guestId: string;
  nick: string;
  joinedAt: string;
  leftAt: string | null;
  totalScore: number;
  alive: boolean;
  isGhost: boolean;
  avatarLook?: AvatarLook | null;
};

async function avatarLooksByGuestIds(
  guestIds: string[],
): Promise<Map<string, AvatarLook | null>> {
  const map = new Map<string, AvatarLook | null>();
  if (guestIds.length === 0) return map;
  const result = await supabaseAdmin
    .from("profiles")
    .select("guest_id,avatar_look")
    .in("guest_id", guestIds)
    .is("deleted_at", null);
  if (result.error) databaseError("avatarLooksByGuestIds", result.error);
  for (const row of result.data ?? []) {
    map.set(
      row.guest_id as string,
      parseStoredAvatarLook(row.avatar_look ?? null),
    );
  }
  return map;
}

export const roomsStore = {
  async createRoom(input: {
    guestId: string;
    nick: string;
  }): Promise<{ room: RoomRow; member: RoomMemberRow }> {
    let code = generateRoomCode();
    for (let attempt = 0; attempt < 8; attempt++) {
      const roomId = randomUUID();
      const memberId = randomUUID();
      // Insert sin .select() — ya conocemos los campos; ahorra round-trip a Supabase.
      const roomInsert = await supabaseAdmin.from("rooms").insert({
        id: roomId,
        code,
        status: "lobby",
        mode: "classic",
        max_players: MAX_PLAYERS,
        created_by_guest_id: input.guestId,
        host_member_id: memberId,
      });

      if (roomInsert.error?.code === "23505") {
        code = generateRoomCode();
        continue;
      }
      if (roomInsert.error) databaseError("createRoom", roomInsert.error);

      const joinedAt = new Date().toISOString();
      const memberInsert = await supabaseAdmin.from("room_members").insert({
        id: memberId,
        room_id: roomId,
        guest_id: input.guestId,
        nick: input.nick,
        is_connected: false,
      });
      if (memberInsert.error) databaseError("createRoom.member", memberInsert.error);

      return {
        room: {
          id: roomId,
          code,
          status: "lobby",
          hostMemberId: memberId,
          maxPlayers: MAX_PLAYERS,
          createdByGuestId: input.guestId,
        },
        member: {
          id: memberId,
          roomId,
          guestId: input.guestId,
          nick: input.nick,
          joinedAt,
          leftAt: null,
          totalScore: 0,
          alive: true,
          isGhost: false,
        },
      };
    }
    throw new Error("No se pudo generar un código de mesa único.");
  },

  async getRoomById(roomId: string): Promise<RoomRow | null> {
    const result = await supabaseAdmin
      .from("rooms")
      .select(
        "id,code,status,host_member_id,max_players,created_by_guest_id,mode,impostor_config",
      )
      .eq("id", roomId)
      .maybeSingle();
    if (result.error) databaseError("getRoomById", result.error);
    if (!result.data) return null;
    return {
      id: result.data.id,
      code: result.data.code,
      status: result.data.status,
      hostMemberId: result.data.host_member_id,
      maxPlayers: result.data.max_players,
      createdByGuestId: result.data.created_by_guest_id,
      mode: (result.data.mode as "classic" | "impostor" | null) ?? "classic",
      impostorConfig:
        (result.data.impostor_config as RoomRow["impostorConfig"]) ?? null,
    };
  },

  async getRoomByCode(codeRaw: string): Promise<RoomRow | null> {
    const code = normalizeRoomCode(codeRaw);
    if (!isValidRoomCode(code)) return null;
    const result = await supabaseAdmin
      .from("rooms")
      .select(
        "id,code,status,host_member_id,max_players,created_by_guest_id,mode,impostor_config",
      )
      .eq("code", code)
      .maybeSingle();
    if (result.error) databaseError("getRoomByCode", result.error);
    if (!result.data) return null;
    return {
      id: result.data.id,
      code: result.data.code,
      status: result.data.status,
      hostMemberId: result.data.host_member_id,
      maxPlayers: result.data.max_players,
      createdByGuestId: result.data.created_by_guest_id,
      mode: (result.data.mode as "classic" | "impostor" | null) ?? "classic",
      impostorConfig:
        (result.data.impostor_config as RoomRow["impostorConfig"]) ?? null,
    };
  },

  async countActiveMembers(roomId: string): Promise<number> {
    const result = await supabaseAdmin
      .from("room_members")
      .select("id", { count: "exact", head: true })
      .eq("room_id", roomId)
      .is("left_at", null);
    if (result.error) databaseError("countActiveMembers", result.error);
    return result.count ?? 0;
  },

  async findActiveMemberByGuest(
    roomId: string,
    guestId: string,
  ): Promise<RoomMemberRow | null> {
    const result = await supabaseAdmin
      .from("room_members")
      .select(
        "id,room_id,guest_id,nick,joined_at,left_at,total_score,alive,is_ghost",
      )
      .eq("room_id", roomId)
      .eq("guest_id", guestId)
      .is("left_at", null)
      .maybeSingle();
    if (result.error) databaseError("findActiveMemberByGuest", result.error);
    if (!result.data) return null;
    return {
      id: result.data.id,
      roomId: result.data.room_id,
      guestId: result.data.guest_id,
      nick: result.data.nick,
      joinedAt: result.data.joined_at,
      leftAt: result.data.left_at,
      totalScore: result.data.total_score,
      alive: result.data.alive !== false,
      isGhost: result.data.is_ghost === true,
    };
  },

  async joinRoom(input: {
    roomId: string;
    guestId: string;
    nick: string;
  }): Promise<RoomMemberRow> {
    const existing = await this.findActiveMemberByGuest(
      input.roomId,
      input.guestId,
    );
    if (existing) {
      if (existing.nick !== input.nick) {
        const upd = await supabaseAdmin
          .from("room_members")
          .update({ nick: input.nick })
          .eq("id", existing.id)
          .is("left_at", null);
        if (upd.error?.code === "23505") {
          throw new ApiError("NICK_TAKEN", "Ese nick ya está en la mesa.", 409);
        }
        if (upd.error) databaseError("joinRoom.rejoin", upd.error);
        return { ...existing, nick: input.nick };
      }
      return existing;
    }

    const memberId = randomUUID();
    const joinedAt = new Date().toISOString();
    const result = await supabaseAdmin.from("room_members").insert({
      id: memberId,
      room_id: input.roomId,
      guest_id: input.guestId,
      nick: input.nick,
      is_connected: false,
    });
    if (result.error?.code === "23505") {
      // Nick taken OR unique guest race — distinguish by re-check
      const raced = await this.findActiveMemberByGuest(
        input.roomId,
        input.guestId,
      );
      if (raced) return raced;
      throw new ApiError("NICK_TAKEN", "Ese nick ya está en la mesa.", 409);
    }
    if (result.error) databaseError("joinRoom", result.error);
    return {
      id: memberId,
      roomId: input.roomId,
      guestId: input.guestId,
      nick: input.nick,
      joinedAt,
      leftAt: null,
      totalScore: 0,
      alive: true,
      isGhost: false,
    };
  },

  async listActiveMembers(roomId: string): Promise<RoomMemberRow[]> {
    const result = await supabaseAdmin
      .from("room_members")
      .select(
        "id,room_id,guest_id,nick,joined_at,left_at,total_score,alive,is_ghost",
      )
      .eq("room_id", roomId)
      .is("left_at", null)
      .order("joined_at", { ascending: true });
    if (result.error) databaseError("listActiveMembers", result.error);
    const rows = result.data ?? [];
    const looks = await avatarLooksByGuestIds(
      rows.map((row) => row.guest_id as string),
    );
    return rows.map((row) => ({
      id: row.id,
      roomId: row.room_id,
      guestId: row.guest_id,
      nick: row.nick,
      joinedAt: row.joined_at,
      leftAt: row.left_at,
      totalScore: row.total_score,
      alive: row.alive !== false,
      isGhost: row.is_ghost === true,
      avatarLook: looks.get(row.guest_id) ?? null,
    }));
  },

  async updateRoomStatus(
    roomId: string,
    status: string,
    patch: {
      hostMemberId?: string | null;
      emptySince?: string | null;
      closedAt?: string | null;
      mode?: "classic" | "impostor";
      impostorConfig?: RoomRow["impostorConfig"];
    } = {},
  ): Promise<void> {
    const result = await supabaseAdmin
      .from("rooms")
      .update({
        status,
        ...(patch.hostMemberId !== undefined
          ? { host_member_id: patch.hostMemberId }
          : {}),
        ...(patch.emptySince !== undefined ? { empty_since: patch.emptySince } : {}),
        ...(patch.closedAt !== undefined ? { closed_at: patch.closedAt } : {}),
        ...(patch.mode !== undefined ? { mode: patch.mode } : {}),
        ...(patch.impostorConfig !== undefined
          ? { impostor_config: patch.impostorConfig }
          : {}),
      })
      .eq("id", roomId);
    if (result.error) databaseError("updateRoomStatus", result.error);
  },

  async setRoomMode(
    roomId: string,
    mode: "classic" | "impostor",
    impostorConfig: RoomRow["impostorConfig"] = null,
  ): Promise<void> {
    const result = await supabaseAdmin
      .from("rooms")
      .update({
        mode,
        impostor_config: mode === "impostor" ? impostorConfig : null,
      })
      .eq("id", roomId);
    if (result.error) databaseError("setRoomMode", result.error);
  },

  async setMaxPlayers(roomId: string, maxPlayers: number): Promise<void> {
    const result = await supabaseAdmin
      .from("rooms")
      .update({ max_players: maxPlayers })
      .eq("id", roomId);
    if (result.error) databaseError("setMaxPlayers", result.error);
  },

  async setMemberGhost(memberId: string, isGhost: boolean): Promise<void> {
    const result = await supabaseAdmin
      .from("room_members")
      .update({
        alive: !isGhost,
        is_ghost: isGhost,
      })
      .eq("id", memberId);
    if (result.error) databaseError("setMemberGhost", result.error);
  },

  async persistImpostorVote(input: {
    roomId: string;
    afterRoundIndex: number;
    votes: Record<string, string>;
    ejectedMemberId: string | null;
    ejectedWasImpostor: boolean | null;
  }): Promise<void> {
    const result = await supabaseAdmin.from("impostor_vote_rounds").insert({
      room_id: input.roomId,
      after_round_index: input.afterRoundIndex,
      votes: input.votes,
      ejected_member_id: input.ejectedMemberId,
      ejected_was_impostor: input.ejectedWasImpostor,
    });
    if (result.error) databaseError("persistImpostorVote", result.error);
  },

  async markMemberLeft(memberId: string, leftAt: string): Promise<void> {
    const result = await supabaseAdmin
      .from("room_members")
      .update({ left_at: leftAt, is_connected: false })
      .eq("id", memberId)
      .is("left_at", null);
    if (result.error) databaseError("markMemberLeft", result.error);
  },

  async setMemberConnected(memberId: string, connected: boolean): Promise<void> {
    const result = await supabaseAdmin
      .from("room_members")
      .update({ is_connected: connected })
      .eq("id", memberId);
    if (result.error) databaseError("setMemberConnected", result.error);
  },

  async persistRound(input: {
    roomId: string;
    roundIndex: number;
    gameSlug: string;
    seed: string;
    contentSnapshot: unknown[];
    startedAt: string;
    endedAt: string;
    results: PlacementResult[];
  }): Promise<void> {
    const roundInsert = await supabaseAdmin
      .from("room_rounds")
      .insert({
        room_id: input.roomId,
        round_index: input.roundIndex,
        game_slug: input.gameSlug,
        seed: input.seed,
        content_snapshot: input.contentSnapshot,
        started_at: input.startedAt,
        ended_at: input.endedAt,
      })
      .select("id")
      .single();
    if (roundInsert.error) databaseError("persistRound.round", roundInsert.error);

    if (input.results.length) {
      const rows = input.results.map((r) => ({
        round_id: roundInsert.data.id,
        member_id: r.memberId,
        placement: r.placement,
        points: r.points,
        raw_score: r.rawScore,
        answered_ms: r.answeredMs,
      }));
      const resultsInsert = await supabaseAdmin
        .from("room_round_results")
        .insert(rows);
      if (resultsInsert.error) {
        databaseError("persistRound.results", resultsInsert.error);
      }

      const ids = input.results.map((r) => r.memberId);
      const current = await supabaseAdmin
        .from("room_members")
        .select("id,total_score")
        .in("id", ids);
      if (current.error) databaseError("persistRound.scores", current.error);

      const scoreById = new Map(
        (current.data ?? []).map((row) => [row.id, row.total_score ?? 0]),
      );
      await Promise.all(
        input.results.map((r) =>
          supabaseAdmin
            .from("room_members")
            .update({
              total_score: (scoreById.get(r.memberId) ?? 0) + r.points,
            })
            .eq("id", r.memberId),
        ),
      );
    }
  },
};
