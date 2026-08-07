import type * as Party from "partykit/server";
import {
  EngineError,
  createEmptyRoom,
  privatePayloadForMember,
  publicRoomState,
  reduce,
  tryReact,
  type LiveRoomState,
} from "../src/domain/mesa/engine";
import { verifyRoomToken } from "../src/domain/mesa/room-token";
import type { MesaGameSlug } from "../src/domain/mesa/phases";
import { EMPTY_TTL_MS, MESA_GAME_SLUGS } from "../src/domain/mesa/phases";
import { scoreEitherOrAnswers, type EitherOrItem } from "../src/domain/games/either-or";
import { scoreTriviaAnswers, type TriviaQuestion } from "../src/domain/games/trivia";
import {
  scoreClubDnaAnswer,
  type ClubDnaPuzzle,
} from "../src/domain/games/club-dna";
import {
  defaultImpostorConfig,
  pickImpostorMemberId,
  shuffleTurnOrder,
  type ClueChannel,
  type HintMode,
  type ImpostorConfig,
  type SecretWord,
} from "../src/domain/mesa/impostor-config";
import {
  isPartyKind,
  type ConsignaCard,
  type PartyQuestion,
  type PrendaCard,
} from "../src/domain/mesa/party";

type ConnState = { memberId: string; guestId: string };

type MemberRow = {
  id: string;
  guestId: string;
  nick: string;
  joinedAt: string;
  totalScore: number;
  alive?: boolean;
  isGhost?: boolean;
  avatarLook?: unknown | null;
};

type RoomMeta = {
  id: string;
  code: string;
  mode?: "classic" | "impostor";
  impostorConfig?: ImpostorConfig | null;
  hostMemberId?: string | null;
  maxPlayers?: number;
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

function roomTokenSecret(env: Party.Room["env"]) {
  return String(env.ROOM_TOKEN_SECRET || "").trim();
}

function internalSecret(env: Party.Room["env"]) {
  const dedicated = String(env.INTERNAL_API_SECRET || "").trim();
  if (dedicated) return dedicated;
  const fallback = roomTokenSecret(env);
  const url = appUrl(env);
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  if (!isLocal) {
    throw new Error(
      "Falta INTERNAL_API_SECRET en PartyKit (obligatorio fuera de localhost).",
    );
  }
  return fallback;
}

const MAX_WS_MESSAGE_CHARS = 4_096;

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
    const answers =
      (payload.answers as Array<{ itemId: string; choiceIndex: number }>) ?? [];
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

function scheduleAlarm(room: Party.Room, state: LiveRoomState) {
  if (state.phase === "countdown" && state.countdownEndsAt) {
    void room.storage.setAlarm(state.countdownEndsAt);
  } else if (state.phase === "playing" && state.round) {
    void room.storage.setAlarm(state.round.endsAt);
  } else if (state.phase === "round_results" && state.resultsEndsAt) {
    void room.storage.setAlarm(state.resultsEndsAt);
  } else if (state.phase === "role_reveal" && state.roleRevealEndsAt) {
    void room.storage.setAlarm(state.roleRevealEndsAt);
  } else if (state.phase === "clue_turns" && state.clueTurnEndsAt) {
    void room.storage.setAlarm(state.clueTurnEndsAt);
  } else if (state.phase === "discussion" && state.discussionEndsAt) {
    void room.storage.setAlarm(state.discussionEndsAt);
  } else if (state.phase === "voting" && state.votingEndsAt) {
    void room.storage.setAlarm(state.votingEndsAt);
  } else if (state.phase === "vote_results" && state.voteResultsEndsAt) {
    void room.storage.setAlarm(state.voteResultsEndsAt);
  } else if (state.phase === "final_guess" && state.finalGuessEndsAt) {
    void room.storage.setAlarm(state.finalGuessEndsAt);
  } else if (state.phase === "party" && state.party) {
    void room.storage.setAlarm(state.party.endsAt);
  } else if (state.emptySince) {
    void room.storage.setAlarm(state.emptySince + EMPTY_TTL_MS);
  }
}

export default class MesaServer implements Party.Server {
  state: LiveRoomState | null = null;
  privateItems: unknown[] = [];
  /** Preguntas con respuesta correcta de la partida party en curso. */
  partyPrivate = new Map<string, TriviaQuestion>();
  /** Prendas ya usadas en esta sesión de mesa (anti-repetición). */
  usedPrendaIds = new Set<string>();
  durationMs = 45_000;
  lastReactAt = new Map<string, number>();
  /** Evita cargas duplicadas de la sala cuando dos conexiones llegan antes
   * de que ninguna haya terminado de hidratar this.state. */
  private ensureStatePromise: Promise<void> | null = null;
  /** Idem, por miembro: dos pestañas del mismo miembro nuevo no deben
   * pisarse ni rechazarse una a la otra con "ya estás en la mesa". */
  private ensureMemberPromises = new Map<string, Promise<void>>();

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

  sendPrivate(conn: Party.Connection, memberId: string) {
    if (!this.state) return;
    const payload = privatePayloadForMember(this.state, memberId);
    if (!payload) return;
    conn.send(JSON.stringify({ type: "player:private", data: payload }));
  }

  sendPrivateAll() {
    if (!this.state || this.state.mode !== "impostor" || !this.state.impostorMemberId) {
      return;
    }
    for (const conn of this.room.getConnections()) {
      const cs = (conn as Party.Connection & { state?: ConnState }).state;
      if (cs?.memberId) this.sendPrivate(conn, cs.memberId);
    }
  }

  /** Consigna secreta solo al actor del Festejo (nunca en room:state). */
  sendFestejoPrivate() {
    if (!this.state?.party || this.state.party.kind !== "festejo") return;
    const f = this.state.party.festejo;
    if (!f || this.state.party.phase !== "acting") return;
    const actorId = f.turnOrder[f.actorIndex];
    if (!actorId) return;
    for (const conn of this.room.getConnections()) {
      const cs = (conn as Party.Connection & { state?: ConnState }).state;
      if (cs?.memberId !== actorId) continue;
      conn.send(
        JSON.stringify({
          type: "player:private",
          data: { festejoConsigna: f.consignaTexto },
        }),
      );
    }
  }

  kickDuplicateTabs(memberId: string, keep: Party.Connection) {
    for (const conn of this.room.getConnections()) {
      if (conn.id === keep.id) continue;
      const cs = (conn as Party.Connection & { state?: ConnState }).state;
      if (cs?.memberId === memberId) {
        conn.send(
          JSON.stringify({
            type: "error",
            error: {
              code: "MULTI_TAB",
              message: "Abriste la mesa en otra pestaña.",
            },
          }),
        );
        conn.close();
      }
    }
  }

  joinMember(state: LiveRoomState, row: MemberRow): LiveRoomState {
    const joined = reduce(state, {
      type: "join",
      memberId: row.id,
      guestId: row.guestId,
      nick: row.nick,
      now: new Date(row.joinedAt).getTime(),
      avatarLook: row.avatarLook ?? null,
    }).state;
    return {
      ...joined,
      members: joined.members.map((m) =>
        m.id === row.id
          ? {
              ...m,
              totalScore: row.totalScore,
              alive: row.alive !== false,
              isGhost: row.isGhost === true,
              avatarLook: row.avatarLook ?? m.avatarLook ?? null,
            }
          : m,
      ),
    };
  }

  async ensureState(meta: { roomId: string; code: string }) {
    if (this.state) return;
    // Sin esto, dos conexiones que llegan antes de que this.state exista
    // pasan las dos el chequeo de arriba y cada una carga y pisa la sala
    // por su cuenta — la que resuelve último gana y descarta cualquier
    // avance de la otra (incluido su propio member.connect).
    if (!this.ensureStatePromise) {
      this.ensureStatePromise = this.loadState(meta).finally(() => {
        this.ensureStatePromise = null;
      });
    }
    await this.ensureStatePromise;
  }

  private async loadState(meta: { roomId: string; code: string }) {
    const loaded = await internal<{
      room: RoomMeta;
      members: MemberRow[];
    }>(this.room.env, {
      action: "load_room",
      roomId: meta.roomId,
    });

    let state = createEmptyRoom({
      roomId: meta.roomId,
      code: meta.code,
      maxPlayers: loaded.room.maxPlayers,
      mode: loaded.room.mode === "impostor" ? "impostor" : "classic",
      impostorConfig:
        loaded.room.mode === "impostor"
          ? defaultImpostorConfig(
              loaded.room.impostorConfig?.clueChannel ?? "spoken",
              loaded.room.impostorConfig?.hintMode ?? "categoria",
            )
          : null,
    });
    for (const row of loaded.members) {
      state = this.joinMember(state, row);
    }
    if (
      loaded.room.hostMemberId &&
      state.members.some((m) => m.id === loaded.room.hostMemberId && !m.leftAt)
    ) {
      state = { ...state, hostMemberId: loaded.room.hostMemberId };
    }
    this.state = state;
  }

  async ensureMember(meta: { roomId: string; memberId: string }) {
    if (!this.state) return;
    const known = this.state.members.some(
      (m) => m.id === meta.memberId && !m.leftAt,
    );
    if (known) return;

    // Mismo problema que ensureState pero por miembro: sin memoizar, dos
    // pestañas del mismo miembro nuevo disparan cada una su propio
    // join → la segunda encuentra al miembro ya sentado (por la primera)
    // y el reducer la rechaza (nick/miembro duplicado) en vez de tratarla
    // como la misma conexión que ya está entrando.
    let promise = this.ensureMemberPromises.get(meta.memberId);
    if (!promise) {
      promise = this.loadMember(meta).finally(() => {
        this.ensureMemberPromises.delete(meta.memberId);
      });
      this.ensureMemberPromises.set(meta.memberId, promise);
    }
    await promise;
  }

  private async loadMember(meta: { roomId: string; memberId: string }) {
    const loaded = await internal<{ members: MemberRow[] }>(this.room.env, {
      action: "load_members",
      roomId: meta.roomId,
    });
    const row = loaded.members.find((m) => m.id === meta.memberId);
    if (!row) {
      throw new EngineError("MEMBER_NOT_FOUND", "No estás en la mesa.");
    }
    if (!this.state) return;
    const known = this.state.members.some(
      (m) => m.id === meta.memberId && !m.leftAt,
    );
    if (known) return;
    this.state = this.joinMember(this.state, row);
  }

  async onConnect(conn: Party.Connection, ctx: Party.ConnectionContext) {
    const secret = roomTokenSecret(this.room.env);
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

    this.kickDuplicateTabs(payload.memberId, conn);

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
    this.sendPrivate(conn, payload.memberId);
    this.broadcastState();
  }

  async onClose(conn: Party.Connection) {
    const memberId = (conn as Party.Connection & { state?: ConnState }).state
      ?.memberId;
    if (!memberId || !this.state) return;
    if (this.state.phase === "finished") return;

    for (const other of this.room.getConnections()) {
      if (other.id === conn.id) continue;
      const cs = (other as Party.Connection & { state?: ConnState }).state;
      if (cs?.memberId === memberId) return;
    }

    try {
      this.state = reduce(this.state, {
        type: "disconnect",
        memberId,
        now: Date.now(),
      }).state;
    } catch (error) {
      if (error instanceof EngineError && error.code === "ROOM_CLOSED") return;
      throw error;
    }
    this.broadcastState();
    scheduleAlarm(this.room, this.state);
  }

  async onMessage(message: string, sender: Party.Connection) {
    if (!this.state) return;
    if (typeof message === "string" && message.length > MAX_WS_MESSAGE_CHARS) {
      this.sendError(sender, "VALIDATION", "Mensaje demasiado largo.");
      return;
    }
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
        // El estado en memoria ya reflejó el leave. Un fallo al persistirlo
        // no puede tirar el resto del handler: los demás jugadores igual
        // necesitan ver el room:state actualizado y la alarma reprogramada.
        try {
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
        } catch (e) {
          console.error(
            `[hh] level=error area=mesa code=PERSIST_LEAVE detail=${
              e instanceof Error ? e.message : "error"
            }`,
          );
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
      } else if (msg.type === "room.set_mode") {
        const mode = String(msg.mode) as "classic" | "impostor";
        const clueChannel = String(
          msg.clueChannel ?? "spoken",
        ) as ClueChannel;
        const hintMode = String(msg.hintMode ?? "categoria") as HintMode;
        this.state = reduce(this.state, {
          type: "set_mode",
          memberId,
          mode,
          clueChannel,
          hintMode,
          now,
        }).state;
        // Igual que set_max_players: no bloquear el broadcast por Supabase.
        void internal(this.room.env, {
          action: "set_mode",
          roomId: this.state.roomId,
          mode: this.state.mode,
          impostorConfig: this.state.impostorConfig
            ? {
                clueChannel: this.state.impostorConfig.clueChannel,
                hintMode: this.state.impostorConfig.hintMode,
              }
            : null,
        }).catch((e) =>
          console.error(
            `[hh] level=error area=mesa code=PERSIST_MODE detail=${
              e instanceof Error ? e.message : "error"
            }`,
          ),
        );
      } else if (msg.type === "room.set_max_players") {
        this.state = reduce(this.state, {
          type: "set_max_players",
          memberId,
          maxPlayers: Number(msg.maxPlayers),
          now,
        }).state;
        // Persistencia en background: el broadcast no espera a Supabase.
        void internal(this.room.env, {
          action: "set_max_players",
          roomId: this.state.roomId,
          maxPlayers: this.state.maxPlayers,
        }).catch((e) =>
          console.error(
            `[hh] level=error area=mesa code=PERSIST_MAX_PLAYERS detail=${
              e instanceof Error ? e.message : "error"
            }`,
          ),
        );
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
      } else if (msg.type === "impostor.start" || msg.type === "room.start") {
        if (this.state.mode === "impostor") {
          const living = this.state.members
            .filter((m) => !m.leftAt && m.alive && !m.isGhost)
            .map((m) => m.id);
          const prepared = await internal<{
            seed: string;
            word: SecretWord;
          }>(this.room.env, {
            action: "prepare_impostor_word",
            roomId: this.state.roomId,
          });
          const impostorId = pickImpostorMemberId(living);
          const turnOrder = shuffleTurnOrder(living);
          this.state = reduce(this.state, {
            type: "start_impostor",
            memberId,
            impostorMemberId: impostorId,
            secretWord: prepared.word,
            turnOrder,
            now,
          }).state;
          await internal(this.room.env, {
            action: "set_status",
            roomId: this.state.roomId,
            status: "playing",
            hostMemberId: this.state.hostMemberId,
          });
          this.sendPrivateAll();
          scheduleAlarm(this.room, this.state);
        } else {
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
          // reduce() valida la fase (PHASE_INVALID si otra "start" ya corrió
          // mientras esperábamos prepare_round). Solo pisamos this.privateItems
          // si la transición realmente aplicó — si no, la ronda ya activa
          // conserva su propia clave de respuestas.
          this.state = reduce(this.state, {
            type: "start",
            memberId,
            gameSlug,
            seed: prepared.seed,
            publicItems: prepared.publicItems,
            durationMs: prepared.durationMs,
            now,
          }).state;
          this.privateItems = prepared.privateItems;
          this.durationMs = prepared.durationMs;
          await internal(this.room.env, {
            action: "set_status",
            roomId: this.state.roomId,
            status: "playing",
            hostMemberId: this.state.hostMemberId,
          });
          scheduleAlarm(this.room, this.state);
        }
      } else if (msg.type === "party.start") {
        const kind = String(msg.kind ?? "");
        if (!isPartyKind(kind)) {
          throw new EngineError("VALIDATION", "Juego party inválido.");
        }
        const actives = this.state.members.filter((m) => !m.leftAt);
        let prenda: PrendaCard | null = null;
        let seed = "";
        let questions: PartyQuestion[] = [];
        let consignas: ConsignaCard[] = [];
        let nextPartyPrivate: Map<string, TriviaQuestion>;

        if (kind === "festejo") {
          const prepared = await internal<{
            seed: string;
            consignas: ConsignaCard[];
          }>(this.room.env, {
            action: "prepare_consignas",
            seed: undefined,
            count: actives.length,
          });
          seed = prepared.seed;
          consignas = prepared.consignas;
          nextPartyPrivate = new Map();
        } else {
          // Duelo: una pregunta por pareja (impares → duelo extra).
          // Torre: ~3 vueltas de turnos, con techo para no vaciar el pool.
          // Hinchada: postas (= techo del equipo largo) + 1 por desempate.
          const questionCount =
            kind === "torre"
              ? Math.min(24, Math.max(6, actives.length * 3))
              : kind === "hinchada"
                ? Math.ceil(actives.length / 2) + 1
                : Math.max(1, Math.ceil(actives.length / 2));
          const prepared = await internal<PrepareRound>(this.room.env, {
            action: "prepare_round",
            roomId: this.state.roomId,
            roundIndex: this.state.roundIndex + 1,
            gameSlug: "trivia_speed",
            count: questionCount,
          });
          seed = prepared.seed;
          questions = prepared.publicItems as PartyQuestion[];
          nextPartyPrivate = new Map(
            (prepared.privateItems as TriviaQuestion[]).map((q) => [q.id, q]),
          );
        }

        if (this.state.prendaEnabled) {
          const prep = await internal<{ prenda: PrendaCard | null }>(
            this.room.env,
            {
              action: "prepare_prenda",
              seed,
              excludeIds: [...this.usedPrendaIds],
            },
          );
          prenda = prep.prenda;
        }
        // reduce() valida la fase; si otro party.start ya corrió mientras
        // esperábamos las llamadas internas, esto tira PHASE_INVALID y no
        // pisamos this.partyPrivate de la partida que sí quedó activa.
        this.state = reduce(this.state, {
          type: "party_start",
          memberId,
          kind,
          seed,
          questions,
          consignas,
          prenda,
          now,
        }).state;
        this.partyPrivate = nextPartyPrivate;
        if (prenda) this.usedPrendaIds.add(prenda.id);
        void internal(this.room.env, {
          action: "set_status",
          roomId: this.state.roomId,
          status: "playing",
          hostMemberId: this.state.hostMemberId,
        }).catch((e) =>
          console.error(
            `[hh] level=error area=mesa code=PERSIST_STATUS detail=${
              e instanceof Error ? e.message : "error"
            }`,
          ),
        );
        scheduleAlarm(this.room, this.state);
      } else if (msg.type === "party.bet") {
        this.state = reduce(this.state, {
          type: "party_bet",
          memberId,
          target: String(msg.target ?? ""),
          now,
        }).state;
      } else if (msg.type === "party.vote") {
        this.state = reduce(this.state, {
          type: "party_vote",
          memberId,
          optionIndex: Number(msg.optionIndex),
          now,
        }).state;
      } else if (msg.type === "party.confirm") {
        const result = reduce(this.state, {
          type: "party_confirm",
          memberId,
          now,
        });
        this.state = result.state;
        await this.handleEffects(result.effects);
        if (this.state.phase === "lobby") {
          void internal(this.room.env, {
            action: "set_status",
            roomId: this.state.roomId,
            status: "lobby",
            hostMemberId: this.state.hostMemberId,
          }).catch((e) =>
            console.error(
              `[hh] level=error area=mesa code=PERSIST_STATUS detail=${
                e instanceof Error ? e.message : "error"
              }`,
            ),
          );
        }
      } else if (msg.type === "room.set_prenda") {
        this.state = reduce(this.state, {
          type: "set_prenda_enabled",
          memberId,
          enabled: Boolean(msg.enabled),
          now,
        }).state;
      } else if (msg.type === "party.answer") {
        const itemId = String(msg.itemId ?? "");
        const choiceIndex = Number(msg.choiceIndex);
        const item = this.partyPrivate.get(itemId);
        const correct =
          !!item &&
          Number.isInteger(choiceIndex) &&
          choiceIndex === item.correctIndex;
        const result = reduce(this.state, {
          type: "party_answer",
          memberId,
          itemId,
          choiceIndex,
          correct,
          now,
        });
        this.state = result.state;
        await this.handleEffects(result.effects);
      } else if (msg.type === "round.answer") {
        if (!this.state.round) {
          throw new EngineError("PHASE_INVALID", "No hay ronda.");
        }
        const answeredMs = Math.max(0, now - this.state.round.startedAt);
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
      } else if (msg.type === "impostor.submit_clue") {
        const result = reduce(this.state, {
          type: "submit_clue",
          memberId,
          text: String(msg.text ?? ""),
          now,
        });
        this.state = result.state;
      } else if (msg.type === "impostor.advance_turn") {
        const result = reduce(this.state, {
          type: "advance_turn",
          memberId,
          now,
        });
        this.state = result.state;
      } else if (msg.type === "impostor.vote" || msg.type === "topo.vote") {
        const targetRaw = String(msg.target ?? msg.targetMemberId ?? "");
        const target = targetRaw === "SKIP" ? ("SKIP" as const) : targetRaw;
        const result = reduce(this.state, {
          type: "vote",
          memberId,
          target,
          now,
        });
        this.state = result.state;
        await this.handleEffects(result.effects);
        if (this.state.lastVoteResult) {
          this.room.broadcast(
            JSON.stringify({
              type: "impostor:vote_result",
              data: this.state.lastVoteResult,
            }),
          );
        }
      } else if (msg.type === "impostor.final_guess") {
        const result = reduce(this.state, {
          type: "final_guess",
          memberId,
          guess: String(msg.guess ?? ""),
          now,
        });
        this.state = result.state;
        await this.handleEffects(result.effects);
      } else {
        this.sendError(sender, "VALIDATION", "Intent desconocido.");
        return;
      }
      this.broadcastState();
      if (this.state) {
        this.sendFestejoPrivate();
        scheduleAlarm(this.room, this.state);
      }
    } catch (e) {
      if (e instanceof EngineError) {
        this.sendError(sender, e.code, e.message);
      } else {
        console.error(
          `[hh] level=error area=mesa code=UNHANDLED detail=${
            e instanceof Error ? e.message : "error"
          }`,
        );
        this.sendError(sender, "VALIDATION", "No se pudo procesar.");
      }
    }
  }

  async handleEffects(effects: ReturnType<typeof reduce>["effects"]) {
    // Cada rama persiste en Supabase vía la API interna. Un fallo de red ahí
    // no puede tirar toda la función: el estado en memoria (this.state) ya
    // avanzó por reduce(), así que igual necesitamos llegar al
    // scheduleAlarm() de abajo y a broadcastState() en el caller. Si no,
    // la sala queda congelada para todos aunque solo haya fallado el guardado.
    for (const effect of effects) {
      try {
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
        } else if (effect.type === "party_persisted" && this.state) {
          this.partyPrivate = new Map();
          await internal(this.room.env, {
            action: "persist_round",
            roomId: this.state.roomId,
            roundIndex: effect.roundIndex,
            gameSlug: `party_${effect.kind}`,
            seed: effect.seed,
            contentSnapshot: [],
            startedAt: new Date(effect.startedAt).toISOString(),
            endedAt: new Date().toISOString(),
            results: effect.results,
          });
        } else if (effect.type === "vote_persisted" && this.state) {
          await internal(this.room.env, {
            action: "persist_impostor_vote",
            roomId: this.state.roomId,
            afterRoundIndex: effect.afterRoundIndex,
            votes: effect.votes,
            ejectedMemberId: effect.ejectedMemberId,
            ejectedWasImpostor: effect.ejectedWasImpostor,
          });
        } else if (effect.type === "match_finished" && this.state) {
          await internal(this.room.env, {
            action: "set_status",
            roomId: this.state.roomId,
            status: "finished",
            closedAt: new Date().toISOString(),
            hostMemberId: this.state.hostMemberId,
          });
        }
      } catch (e) {
        console.error(
          `[hh] level=error area=mesa code=PERSIST_EFFECT effect=${effect.type} detail=${
            e instanceof Error ? e.message : "error"
          }`,
        );
      }
    }
    if (this.state) scheduleAlarm(this.room, this.state);
  }

  async onAlarm() {
    if (!this.state) return;
    const now = Date.now();
    const prevPhase = this.state.phase;
    const result = reduce(this.state, { type: "tick", now });
    this.state = result.state;
    await this.handleEffects(result.effects);

    if (prevPhase === "role_reveal" && this.state.phase === "clue_turns") {
      this.sendPrivateAll();
    }
    this.sendFestejoPrivate();
    if (this.state.phase === "finished" && this.state.factionWinner) {
      this.room.broadcast(
        JSON.stringify({
          type: "impostor:finished",
          data: {
            factionWinner: this.state.factionWinner,
            secretWord: this.state.secretWord?.word ?? null,
            members: publicRoomState(this.state).members,
          },
        }),
      );
    }
    if (this.state.phase === "lobby" && prevPhase !== "lobby") {
      try {
        await internal(this.room.env, {
          action: "set_status",
          roomId: this.state.roomId,
          status: "lobby",
          hostMemberId: this.state.hostMemberId,
        });
      } catch (e) {
        console.error(
          `[hh] level=error area=mesa code=PERSIST_STATUS_LOBBY detail=${
            e instanceof Error ? e.message : "error"
          }`,
        );
      }
    }

    this.broadcastState();
    scheduleAlarm(this.room, this.state);
  }
}
