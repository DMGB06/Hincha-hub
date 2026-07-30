import { randomUUID } from "crypto";
import { generateRoomCode, normalizeRoomCode, isValidRoomCode } from "@/domain/mesa/code";
import { MAX_PLAYERS } from "@/domain/mesa/phases";
import { ApiError } from "@/lib/api";
import { supabaseAdmin } from "@/server/db/supabase";
import type { PlacementResult } from "@/domain/mesa/scoring";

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
};

export type RoomMemberRow = {
  id: string;
  roomId: string;
  guestId: string;
  nick: string;
  joinedAt: string;
  leftAt: string | null;
  totalScore: number;
};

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
        },
      };
    }
    throw new Error("No se pudo generar un código de mesa único.");
  },

  async getRoomByCode(codeRaw: string): Promise<RoomRow | null> {
    const code = normalizeRoomCode(codeRaw);
    if (!isValidRoomCode(code)) return null;
    const result = await supabaseAdmin
      .from("rooms")
      .select("id,code,status,host_member_id,max_players,created_by_guest_id")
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

  async joinRoom(input: {
    roomId: string;
    guestId: string;
    nick: string;
  }): Promise<RoomMemberRow> {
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
    };
  },

  async listActiveMembers(roomId: string): Promise<RoomMemberRow[]> {
    const result = await supabaseAdmin
      .from("room_members")
      .select("id,room_id,guest_id,nick,joined_at,left_at,total_score")
      .eq("room_id", roomId)
      .is("left_at", null)
      .order("joined_at", { ascending: true });
    if (result.error) databaseError("listActiveMembers", result.error);
    return (result.data ?? []).map((row) => ({
      id: row.id,
      roomId: row.room_id,
      guestId: row.guest_id,
      nick: row.nick,
      joinedAt: row.joined_at,
      leftAt: row.left_at,
      totalScore: row.total_score,
    }));
  },

  async updateRoomStatus(
    roomId: string,
    status: string,
    patch: { hostMemberId?: string | null; emptySince?: string | null; closedAt?: string | null } = {},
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
      })
      .eq("id", roomId);
    if (result.error) databaseError("updateRoomStatus", result.error);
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
