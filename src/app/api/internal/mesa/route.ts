import { ApiError, fail, ok } from "@/lib/api";
import type { MesaGameSlug } from "@/domain/mesa/phases";
import { MESA_GAME_SLUGS } from "@/domain/mesa/phases";
import { buildPublicRoundItems } from "@/server/games/round-content";
import { roomsStore } from "@/server/mesa/rooms-store";
import { fnv1aHex } from "@/domain/solo/daily";
import { store } from "@/server/store";

function assertInternal(req: Request) {
  const secret = process.env.ROOM_TOKEN_SECRET?.trim();
  const header = req.headers.get("x-hh-internal");
  if (!secret || header !== secret) {
    throw new ApiError("UNAUTHORIZED", "No autorizado.", 401);
  }
}

export async function POST(req: Request) {
  try {
    assertInternal(req);
    const body = (await req.json()) as {
      action?: string;
      gameSlug?: string;
      roomId?: string;
      roundIndex?: number;
      seed?: string;
      contentSnapshot?: unknown[];
      startedAt?: string;
      endedAt?: string;
      results?: Array<{
        memberId: string;
        placement: number;
        points: number;
        rawScore: number;
        answeredMs: number | null;
      }>;
      status?: string;
      hostMemberId?: string | null;
      memberId?: string;
      leftAt?: string;
      closedAt?: string | null;
    };

    if (body.action === "prepare_round") {
      const gameSlug = body.gameSlug as MesaGameSlug;
      if (!MESA_GAME_SLUGS.includes(gameSlug)) {
        throw new ApiError("VALIDATION", "Juego inválido.", 400);
      }
      const game = await store.getGame(gameSlug);
      if (!game) throw new ApiError("CONTENT_UNAVAILABLE", "Sin juego.", 503);
      const seed =
        body.seed ??
        fnv1aHex(`${body.roomId}:${body.roundIndex}:${gameSlug}:${Date.now()}`);
      const built = await buildPublicRoundItems(
        gameSlug,
        seed,
        game.itemsPerSession,
      );
      return ok({
        seed,
        durationMs: game.targetDurationSec * 1000,
        publicItems: built.publicItems,
        privateItems: built.privateItems,
      });
    }

    if (body.action === "persist_round") {
      if (!body.roomId || !body.roundIndex || !body.gameSlug || !body.seed) {
        throw new ApiError("VALIDATION", "Datos incompletos.", 400);
      }
      await roomsStore.persistRound({
        roomId: body.roomId,
        roundIndex: body.roundIndex,
        gameSlug: body.gameSlug,
        seed: body.seed,
        contentSnapshot: body.contentSnapshot ?? [],
        startedAt: body.startedAt ?? new Date().toISOString(),
        endedAt: body.endedAt ?? new Date().toISOString(),
        results: body.results ?? [],
      });
      await roomsStore.updateRoomStatus(body.roomId, "lobby");
      return ok({ saved: true });
    }

    if (body.action === "set_status") {
      if (!body.roomId || !body.status) {
        throw new ApiError("VALIDATION", "Datos incompletos.", 400);
      }
      await roomsStore.updateRoomStatus(body.roomId, body.status, {
        hostMemberId: body.hostMemberId,
        closedAt: body.closedAt,
      });
      return ok({ saved: true });
    }

    if (body.action === "member_left") {
      if (!body.memberId || !body.leftAt) {
        throw new ApiError("VALIDATION", "Datos incompletos.", 400);
      }
      await roomsStore.markMemberLeft(body.memberId, body.leftAt);
      return ok({ saved: true });
    }

    if (body.action === "load_members") {
      if (!body.roomId) throw new ApiError("VALIDATION", "Falta roomId.", 400);
      const members = await roomsStore.listActiveMembers(body.roomId);
      return ok({ members });
    }

    throw new ApiError("VALIDATION", "Acción desconocida.", 400);
  } catch (e) {
    return fail(e);
  }
}
