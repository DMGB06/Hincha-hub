import type * as Party from "partykit/server";
import {
  EngineError,
  createEmptyRoom,
  publicRoomState,
  reduce,
  tryReact,
  type LiveRoomState,
} from "../src/domain/mesa/engine";
import { verifyRoomToken } from "../src/domain/mesa/room-token";
import type { MesaGameSlug } from "../src/domain/mesa/phases";
import { MESA_GAME_SLUGS } from "../src/domain/mesa/phases";
import { scoreEitherOrAnswers, type EitherOrItem } from "../src/domain/games/either-or";
import { scoreTriviaAnswers, type TriviaQuestion } from "../src/domain/games/trivia";
import {
  scoreClubDnaAnswer,
  type ClubDnaPuzzle,
} from "../src/domain/games/club-dna";

type ConnState = { memberId: string; guestId: string };

type MemberRow = {
  id: string;
  guestId: string;
  nick: string;
  joinedAt: string;
  totalScore: number;
};

type PrepareRound = {
  seed: string;
  durationMs: number;
  publicItems: unknown[];
  privateItems: unknown[];
};

function appUrl(env: Party.Room["env"]) {
  return String(env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}

function internalSecret(env: Party.Room["env"]) {
  return String(env.ROOM_TOKEN_SECRET || "");
}

async function internal<T>(
  env: Party.Room["env"],
  body: Record<string, unknown>,
): Promise<T> {
  const url = `${appUrl(env)}/api/internal/mesa`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-hh-internal": internalSecret(env),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      `No pude contactar la app en ${url}. Revisá que corra ahí y que NEXT_PUBLIC_APP_URL apunte al mismo puerto.`,
    );
  }

  const raw = await res.text();
  let json: { ok: boolean; data?: T; error?: { message: string } };
  try {
    json = JSON.parse(raw) as typeof json;
  } catch {
    throw new Error(
      `${url} respondió HTTP ${res.status} sin JSON. Revisá que NEXT_PUBLIC_APP_URL apunte a esta app.`,
    );
  }

  if (!json.ok || !json.data) {
    throw new Error(json.error?.message || "Error interno mesa");
  }
  return json.data;
}

function scoreAnswer(
  gameSlug: MesaGameSlug,
  privateItems: unknown[],
  payload: Record<string, unknown>,
  answeredMs: number,
  durationMs: number,
): number {
  const targetSec = Math.round(durationMs / 1000);
  if (gameSlug === "trivia_speed") {
    const items = privateItems as TriviaQuestion[];
    const answers = (payload.answers as Array<{ itemId: string; choiceIndex: number }>) ?? [];
    return scoreTriviaAnswers(items, answers, answeredMs, targetSec).score;
  }
  if (gameSlug === "either_or") {
    const items = privateItems as EitherOrItem[];
    const answers =
      (payload.answers as Array<{ itemId: string; choice: "A" | "B" }>) ?? [];
    return scoreEitherOrAnswers(items, answers, answeredMs, targetSec).score;
  }
  const puzzle = (privateItems as ClubDnaPuzzle[])[0];
  return scoreClubDnaAnswer(
    puzzle,
    String(payload.answerText ?? ""),
    answeredMs,
    targetSec,
  ).score;
}

export default class MesaServer implements Party.Server {
  state: LiveRoomState | null = null;
  privateItems: unknown[] = [];
  durationMs = 45_000;
  lastReactAt = new Map<string, number>();

  constructor(readonly room: Party.Room) {}

  async onStart() {
    // idle until first connection hydrates
  }

  broadcastState() {
    if (!this.state) return;
    this.room.broadcast(
      JSON.stringify({ type: "room:state", data: publicRoomState(this.state) }),
    );
  }

  sendError(conn: Party.Connection, code: string, message: string) {
    conn.send(JSON.stringify({ type: "error", error: { code, message } }));
  }

  async loadMembers(roomId: string): Promise<MemberRow[]> {
    const loaded = await internal<{ members: MemberRow[] }>(this.room.env, {
      action: "load_members",
      roomId,
    });
    return loaded.members;
  }

  joinMember(state: LiveRoomState, row: MemberRow): LiveRoomState {
    const joined = reduce(state, {
      type: "join",
      memberId: row.id,
      guestId: row.guestId,
      nick: row.nick,
      now: new Date(row.joinedAt).getTime(),
    }).state;
    return {
      ...joined,
      members: joined.members.map((m) =>
        m.id === row.id ? { ...m, totalScore: row.totalScore } : m,
      ),
    };
  }

  async ensureState(meta: { roomId: string; code: string }) {
    if (this.state) return;
    const members = await this.loadMembers(meta.roomId);

    let state = createEmptyRoom({ roomId: meta.roomId, code: meta.code });
    for (const row of members) {
      state = this.joinMember(state, row);
    }
    this.state = state;
  }

  /**
   * Quien se une por HTTP después de que la sala ya está viva no existe en el
   * estado en memoria (ensureState hidrata una sola vez), así que lo traemos
   * de la DB al conectarse. Sin esto, el nuevo jugador ve la sala pero el
   * servidor lo rechaza con "No estás en la mesa".
   */
  async ensureMember(meta: { roomId: string; memberId: string }) {
    if (!this.state) return;
    const known = this.state.members.some(
      (m) => m.id === meta.memberId && !m.leftAt,
    );
    if (known) return;

    const members = await this.loadMembers(meta.roomId);
    const row = members.find((m) => m.id === meta.memberId);
    if (!row) {
      throw new EngineError("MEMBER_NOT_FOUND", "No estás en la mesa.");
    }
    this.state = this.joinMember(this.state, row);
  }

  async onConnect(conn: Party.Connection, ctx: Party.ConnectionContext) {
    const secret = internalSecret(this.room.env);
    if (!secret) {
      this.sendError(
        conn,
        "SERVER_MISCONFIGURED",
        "Falta ROOM_TOKEN_SECRET en el servidor de mesas.",
      );
      conn.close();
      return;
    }

    const url = new URL(ctx.request.url);
    const token = url.searchParams.get("token") || "";
    const payload = await verifyRoomToken(secret, token);
    if (!payload || payload.code !== this.room.id) {
      this.sendError(conn, "UNAUTHORIZED", "Token inválido.");
      conn.close();
      return;
    }

    try {
      await this.ensureState(payload);
      await this.ensureMember(payload);
    } catch (error) {
      this.sendError(
        conn,
        error instanceof EngineError ? error.code : "ROOM_UNAVAILABLE",
        error instanceof Error ? error.message : "No pude cargar la mesa.",
      );
      conn.close();
      return;
    }

    if (!this.state) {
      conn.close();
      return;
    }

    (conn as Party.Connection & { state?: ConnState }).state = {
      memberId: payload.memberId,
      guestId: payload.guestId,
    };

    const reduced = reduce(this.state, {
      type: "connect",
      memberId: payload.memberId,
      now: Date.now(),
    });
    this.state = reduced.state;
    conn.send(
      JSON.stringify({ type: "room:state", data: publicRoomState(this.state) }),
    );
    this.broadcastState();
  }

  async onClose(conn: Party.Connection) {
    const memberId = (conn as Party.Connection & { state?: ConnState }).state
      ?.memberId;
    if (!memberId || !this.state) return;
    this.state = reduce(this.state, {
      type: "disconnect",
      memberId,
      now: Date.now(),
    }).state;
    this.broadcastState();
  }

  async onMessage(message: string, sender: Party.Connection) {
    if (!this.state) return;
    const memberId = (sender as Party.Connection & { state?: ConnState }).state
      ?.memberId;
    if (!memberId) return;

    let msg: { type: string; [k: string]: unknown };
    try {
      msg = JSON.parse(message) as { type: string };
    } catch {
      this.sendError(sender, "VALIDATION", "Mensaje inválido.");
      return;
    }

    const now = Date.now();
    try {
      if (msg.type === "member.ready") {
        this.state = reduce(this.state, {
          type: "ready",
          memberId,
          ready: Boolean(msg.ready),
          now,
        }).state;
      } else if (msg.type === "member.leave") {
        this.state = reduce(this.state, { type: "leave", memberId, now }).state;
        await internal(this.room.env, {
          action: "member_left",
          memberId,
          leftAt: new Date(now).toISOString(),
        });
        if (this.state.phase === "finished") {
          await internal(this.room.env, {
            action: "set_status",
            roomId: this.state.roomId,
            status: "finished",
            closedAt: new Date(now).toISOString(),
            hostMemberId: null,
          });
        } else {
          await internal(this.room.env, {
            action: "set_status",
            roomId: this.state.roomId,
            status: "lobby",
            hostMemberId: this.state.hostMemberId,
          });
        }
      } else if (msg.type === "lobby.react") {
        const last = this.lastReactAt.get(memberId) ?? 0;
        if (now - last < 1000) {
          throw new EngineError("RATE_LIMITED", "Frená las reacciones.");
        }
        this.lastReactAt.set(memberId, now);
        const effect = tryReact(this.state, memberId, String(msg.reaction), now);
        if (effect.type !== "reaction") return;
        this.room.broadcast(
          JSON.stringify({
            type: "lobby:react",
            data: {
              memberId: effect.memberId,
              reaction: effect.reaction,
              at: effect.at,
            },
          }),
        );
        return;
      } else if (msg.type === "room.select_game") {
        const gameSlug = String(msg.gameSlug) as MesaGameSlug;
        if (!MESA_GAME_SLUGS.includes(gameSlug)) {
          throw new EngineError("VALIDATION", "Juego inválido.");
        }
        this.state = reduce(this.state, {
          type: "select_game",
          memberId,
          gameSlug,
          now,
        }).state;
      } else if (msg.type === "room.start") {
        const gameSlug = String(
          msg.gameSlug || this.state.selectedGame || "trivia_speed",
        ) as MesaGameSlug;
        if (!MESA_GAME_SLUGS.includes(gameSlug)) {
          throw new EngineError("VALIDATION", "Juego inválido.");
        }
        const prepared = await internal<PrepareRound>(this.room.env, {
          action: "prepare_round",
          roomId: this.state.roomId,
          roundIndex: this.state.roundIndex + 1,
          gameSlug,
        });
        this.privateItems = prepared.privateItems;
        this.durationMs = prepared.durationMs;
        this.state = reduce(this.state, {
          type: "start",
          memberId,
          gameSlug,
          seed: prepared.seed,
          publicItems: prepared.publicItems,
          durationMs: prepared.durationMs,
          now,
        }).state;
        await internal(this.room.env, {
          action: "set_status",
          roomId: this.state.roomId,
          status: "playing",
          hostMemberId: this.state.hostMemberId,
        });
        this.room.storage.setAlarm(this.state.countdownEndsAt ?? now + 3000);
      } else if (msg.type === "round.answer") {
        if (!this.state.round) {
          throw new EngineError("PHASE_INVALID", "No hay ronda.");
        }
        const answeredMs = Math.max(
          0,
          now - this.state.round.startedAt,
        );
        const rawScore = scoreAnswer(
          this.state.round.gameSlug,
          this.privateItems,
          msg,
          answeredMs,
          this.durationMs,
        );
        const result = reduce(this.state, {
          type: "answer",
          memberId,
          rawScore,
          answeredMs,
          now,
        });
        this.state = result.state;
        await this.handleEffects(result.effects);
      } else {
        this.sendError(sender, "VALIDATION", "Intent desconocido.");
        return;
      }
      this.broadcastState();
    } catch (e) {
      if (e instanceof EngineError) {
        this.sendError(sender, e.code, e.message);
      } else {
        console.error(e);
        this.sendError(sender, "VALIDATION", "No se pudo procesar.");
      }
    }
  }

  async handleEffects(
    effects: ReturnType<typeof reduce>["effects"],
  ) {
    for (const effect of effects) {
      if (effect.type === "round_persisted" && this.state) {
        await internal(this.room.env, {
          action: "persist_round",
          roomId: this.state.roomId,
          roundIndex: effect.round.index,
          gameSlug: effect.round.gameSlug,
          seed: effect.round.seed,
          contentSnapshot: effect.round.publicItems,
          startedAt: new Date(effect.round.startedAt).toISOString(),
          endedAt: new Date().toISOString(),
          results: effect.results,
        });
        this.privateItems = [];
        if (this.state.resultsEndsAt) {
          this.room.storage.setAlarm(this.state.resultsEndsAt);
        }
      }
    }
  }

  async onAlarm() {
    if (!this.state) return;
    const now = Date.now();
    const result = reduce(this.state, { type: "tick", now });
    this.state = result.state;
    await this.handleEffects(result.effects);
    this.broadcastState();
    if (this.state.phase === "countdown" && this.state.countdownEndsAt) {
      this.room.storage.setAlarm(this.state.countdownEndsAt);
    } else if (this.state.phase === "playing" && this.state.round) {
      this.room.storage.setAlarm(this.state.round.endsAt);
    } else if (this.state.phase === "round_results" && this.state.resultsEndsAt) {
      this.room.storage.setAlarm(this.state.resultsEndsAt);
    } else if (this.state.emptySince) {
      this.room.storage.setAlarm(this.state.emptySince + 10 * 60 * 1000);
    }
  }
}
