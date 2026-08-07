import { ApiError, fail, ok } from "@/lib/api";
import type { MesaGameSlug } from "@/domain/mesa/phases";
import { MAX_PLAYERS, MESA_GAME_SLUGS, MIN_PLAYERS_TO_START } from "@/domain/mesa/phases";
import { buildPublicRoundItems } from "@/server/games/round-content";
import { assertInternalRequest } from "@/server/internal-secret";
import { roomsStore } from "@/server/mesa/rooms-store";
import { fnv1aHex, pickIndices } from "@/domain/solo/daily";
import { store } from "@/server/store";

export async function POST(req: Request) {
  try {
    assertInternalRequest(req);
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
      mode?: "classic" | "impostor";
      impostorConfig?: {
        clueChannel: "spoken" | "typed";
        hintMode?: "categoria" | "sin_pista";
      } | null;
      afterRoundIndex?: number;
      votes?: Record<string, string>;
      ejectedMemberId?: string | null;
      ejectedWasImpostor?: boolean | null;
      isGhost?: boolean;
      maxPlayers?: number;
      count?: number;
      excludeIds?: string[];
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
      const count =
        Number.isInteger(body.count) && body.count! >= 1 && body.count! <= 30
          ? body.count!
          : game.itemsPerSession;
      const built = await buildPublicRoundItems(gameSlug, seed, count);
      return ok({
        seed,
        durationMs: game.targetDurationSec * 1000,
        publicItems: built.publicItems,
        privateItems: built.privateItems,
      });
    }

    if (body.action === "prepare_prenda") {
      const pool = await store.getPrendasPool();
      if (!pool.length) return ok({ prenda: null });
      const exclude = new Set(body.excludeIds ?? []);
      let candidates = pool.filter((p) => !exclude.has(p.id));
      // Si la sesión ya quemó todas, se reinicia el ciclo.
      if (!candidates.length) candidates = pool;
      const seed = body.seed ?? fnv1aHex(`prenda:${Date.now()}`);
      const [idx] = pickIndices(seed, candidates.length, 1);
      return ok({ prenda: candidates[idx ?? 0] ?? null });
    }

    if (body.action === "prepare_consignas") {
      const pool = await store.getConsignasPool();
      if (!pool.length) {
        throw new ApiError(
          "CONTENT_UNAVAILABLE",
          "No hay consignas de Festejo.",
          503,
        );
      }
      const requestedCount = Number.isInteger(body.count) ? body.count! : 4;
      const count = Math.max(1, Math.min(requestedCount, pool.length));
      const seed = body.seed ?? fnv1aHex(`consignas:${Date.now()}`);
      const indices = pickIndices(seed, pool.length, count);
      return ok({
        seed,
        consignas: indices.map((i) => pool[i]!).filter(Boolean),
      });
    }

    if (body.action === "prepare_impostor_word") {
      if (!body.roomId) throw new ApiError("VALIDATION", "Falta roomId.", 400);
      const pool = await store.getImpostorWordPool();
      if (!pool.length) {
        throw new ApiError(
          "CONTENT_UNAVAILABLE",
          "No hay palabras de Impostor.",
          503,
        );
      }
      const seed =
        body.seed ?? fnv1aHex(`${body.roomId}:impostor:${Date.now()}`);
      const [idx] = pickIndices(seed, pool.length, 1);
      const word = pool[idx]!;
      return ok({
        seed,
        word: {
          id: word.id,
          word: word.word,
          category: word.category,
        },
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

    if (body.action === "set_mode") {
      if (!body.roomId || !body.mode) {
        throw new ApiError("VALIDATION", "Datos incompletos.", 400);
      }
      await roomsStore.setRoomMode(
        body.roomId,
        body.mode,
        body.mode === "impostor" ? (body.impostorConfig ?? null) : null,
      );
      return ok({ saved: true });
    }

    if (body.action === "set_max_players") {
      if (
        !body.roomId ||
        !Number.isInteger(body.maxPlayers) ||
        body.maxPlayers! < MIN_PLAYERS_TO_START ||
        body.maxPlayers! > MAX_PLAYERS
      ) {
        throw new ApiError("VALIDATION", "Datos incompletos.", 400);
      }
      await roomsStore.setMaxPlayers(body.roomId, body.maxPlayers!);
      return ok({ saved: true });
    }

    if (body.action === "persist_impostor_vote") {
      if (!body.roomId || !body.afterRoundIndex || !body.votes) {
        throw new ApiError("VALIDATION", "Datos incompletos.", 400);
      }
      await roomsStore.persistImpostorVote({
        roomId: body.roomId,
        afterRoundIndex: body.afterRoundIndex,
        votes: body.votes,
        ejectedMemberId: body.ejectedMemberId ?? null,
        ejectedWasImpostor: body.ejectedWasImpostor ?? null,
      });
      if (body.ejectedMemberId) {
        await roomsStore.setMemberGhost(body.ejectedMemberId, true);
      }
      return ok({ saved: true });
    }

    if (body.action === "set_member_ghost") {
      if (!body.memberId || body.isGhost === undefined) {
        throw new ApiError("VALIDATION", "Datos incompletos.", 400);
      }
      await roomsStore.setMemberGhost(body.memberId, body.isGhost);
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

    if (body.action === "load_room") {
      if (!body.roomId) throw new ApiError("VALIDATION", "Falta roomId.", 400);
      const room = await roomsStore.getRoomById(body.roomId);
      if (!room) throw new ApiError("ROOM_NOT_FOUND", "Mesa no encontrada.", 404);
      const members = await roomsStore.listActiveMembers(body.roomId);
      return ok({ room, members });
    }

    throw new ApiError("VALIDATION", "Acción desconocida.", 400);
  } catch (e) {
    return fail(e);
  }
}
