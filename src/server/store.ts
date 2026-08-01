import type { AtajaPenalItem } from "@/domain/games/ataja-penal";
import type { CadenaTacticaItem } from "@/domain/games/cadena-tactica";
import type {
  CamisetaCodigoItem,
  CamisetaPattern,
} from "@/domain/games/camiseta-codigo";
import type { DecadaLocaItem } from "@/domain/games/decada-loca";
import type { EitherOrItem } from "@/domain/games/either-or";
import type { GolazoExactoItem } from "@/domain/games/golazo-exacto";
import type {
  JuezLineaItem,
  JuezLineaScene,
} from "@/domain/games/juez-linea";
import type { CambioDtItem } from "@/domain/games/cambio-dt";
import type {
  RankeaEntry,
  RankeaRachaItem,
} from "@/domain/games/rankea-racha";
import type { TriviaQuestion } from "@/domain/games/trivia";
import type { VarMentalItem } from "@/domain/games/var-mental";
import type { ConsignaCard, PrendaCard } from "@/domain/mesa/party";
import type { ClubDnaPuzzle } from "@/domain/games/club-dna";
import type { MitoVerdadItem } from "@/domain/games/mito-verdad";
import type { DetectiveCifrasItem } from "@/domain/games/detective-cifras";
import type { FutAnagramaItem } from "@/domain/games/fut-anagrama";
import type { ApodosItem } from "@/domain/games/apodos";
import type { DobleCondicionItem } from "@/domain/games/doble-condicion";
import type { MasMenosItem } from "@/domain/games/mas-menos";
import type {
  MemoriaFlashItem,
  MemoriaFlashPlayable,
} from "@/domain/games/memoria-flash";
import type { QuienSoyItem } from "@/domain/games/quien-soy";
import type { Difficulty } from "@/domain/solo/difficulty";
import { ApiError } from "@/lib/api";
import { supabaseAdmin } from "@/server/db/supabase";
import {
  GAME_SESSION_KEYS,
  GAME_SLUGS,
  type GameSlug,
} from "@/server/solo/content";

export type GuestRecord = {
  id: string;
  nick: string | null;
  createdAt: string;
  lastSeenAt: string;
};

export type SoloSession = {
  id: string;
  guestId: string;
  mode: "practice" | "daily";
  gameSlug: GameSlug;
  startedAt: number;
  endsAt: number;
  submitted: boolean;
  challengeDate?: string;
  /** Dificultad elegida en practice; ausente en daily y sesiones viejas. */
  difficulty?: Difficulty;
  triviaItems?: TriviaQuestion[];
  eitherItems?: EitherOrItem[];
  clubDnaItems?: ClubDnaPuzzle[];
  mitoVerdadItems?: MitoVerdadItem[];
  detectiveCifrasItems?: DetectiveCifrasItem[];
  futAnagramaItems?: FutAnagramaItem[];
  apodosItems?: ApodosItem[];
  dobleCondicionItems?: DobleCondicionItem[];
  masMenosItems?: MasMenosItem[];
  memoriaFlashItems?: MemoriaFlashPlayable[];
  quienSoyItems?: QuienSoyItem[];
  cadenaTacticaItems?: CadenaTacticaItem[];
  camisetaCodigoItems?: CamisetaCodigoItem[];
  cambioDtItems?: CambioDtItem[];
  rankeaRachaItems?: RankeaRachaItem[];
  decadaLocaItems?: DecadaLocaItem[];
  varMentalItems?: VarMentalItem[];
  juezLineaItems?: JuezLineaItem[];
  atajaPenalItems?: AtajaPenalItem[];
  golazoExactoItems?: GolazoExactoItem[];
};

export type SoloScoreRow = {
  id: string;
  guestId: string;
  mode: "practice" | "daily";
  gameSlug: GameSlug;
  score: number;
  durationMs: number;
  correct: number;
  total: number;
  challengeDate?: string;
  createdAt: string;
};

export type GameRecord = {
  slug: GameSlug;
  nameEs: string;
  descriptionEs: string;
  enabledSolo: boolean;
  targetDurationSec: number;
  itemsPerSession: number;
};

export type DailyChallengeRecord = {
  challengeDate: string;
  gameSlug: GameSlug;
  seedHash: string;
  timezone: string;
};

function databaseError(operation: string, error: unknown): never {
  console.error(`[supabase:${operation}]`, error);
  throw new Error("No se pudo acceder a la base de datos.");
}

const POOL_CACHE_TTL_MS = 60_000;
type PoolCache<T> = { at: number; value: T };
export type ImpostorWordRecord = {
  id: string;
  word: string;
  category: string | null;
};

let triviaPoolCache: PoolCache<TriviaQuestion[]> | null = null;
let eitherOrPoolCache: PoolCache<EitherOrItem[]> | null = null;
let clubDnaPoolCache: PoolCache<ClubDnaPuzzle[]> | null = null;
let mitoVerdadPoolCache: PoolCache<MitoVerdadItem[]> | null = null;
let detectiveCifrasPoolCache: PoolCache<DetectiveCifrasItem[]> | null = null;
let futAnagramaPoolCache: PoolCache<FutAnagramaItem[]> | null = null;
let apodosPoolCache: PoolCache<ApodosItem[]> | null = null;
let dobleCondicionPoolCache: PoolCache<DobleCondicionItem[]> | null = null;
let masMenosPoolCache: PoolCache<MasMenosItem[]> | null = null;
let memoriaFlashPoolCache: PoolCache<MemoriaFlashItem[]> | null = null;
let quienSoyPoolCache: PoolCache<QuienSoyItem[]> | null = null;
let cadenaTacticaPoolCache: PoolCache<CadenaTacticaItem[]> | null = null;
let camisetaCodigoPoolCache: PoolCache<CamisetaCodigoItem[]> | null = null;
let cambioDtPoolCache: PoolCache<CambioDtItem[]> | null = null;
let rankeaRachaPoolCache: PoolCache<RankeaRachaItem[]> | null = null;
let prendasPoolCache: PoolCache<PrendaCard[]> | null = null;
let consignasPoolCache: PoolCache<ConsignaCard[]> | null = null;
let decadaLocaPoolCache: PoolCache<DecadaLocaItem[]> | null = null;
let varMentalPoolCache: PoolCache<VarMentalItem[]> | null = null;
let juezLineaPoolCache: PoolCache<JuezLineaItem[]> | null = null;
let atajaPenalPoolCache: PoolCache<AtajaPenalItem[]> | null = null;
let golazoExactoPoolCache: PoolCache<GolazoExactoItem[]> | null = null;
let gamesCache: PoolCache<GameRecord[]> | null = null;
let dailyChallengeCache: PoolCache<DailyChallengeRecord> | null = null;
let impostorWordPoolCache: PoolCache<ImpostorWordRecord[]> | null = null;

function fromCache<T>(entry: PoolCache<T> | null): T | null {
  if (!entry) return null;
  if (Date.now() - entry.at > POOL_CACHE_TTL_MS) return null;
  return entry.value;
}

/** Campo spreadable con la dificultad de una fila (medio implícito si falta). */
function difficultyField(value: unknown): { difficulty?: Difficulty } {
  return value === "facil" || value === "medio" || value === "dificil"
    ? { difficulty: value }
    : {};
}

function asGameSlug(value: string): GameSlug {
  if ((GAME_SLUGS as readonly string[]).includes(value)) {
    return value as GameSlug;
  }
  throw new Error(`Juego desconocido en la base de datos: ${value}`);
}

function tryGameSlug(value: string): GameSlug | null {
  return (GAME_SLUGS as readonly string[]).includes(value)
    ? (value as GameSlug)
    : null;
}

function mapGame(row: {
  slug: string;
  name_es: string;
  description_es: string;
  enabled_solo: boolean;
  target_duration_sec: number;
  items_per_session: number;
}): GameRecord | null {
  const slug = tryGameSlug(row.slug);
  if (!slug) return null;
  return {
    slug,
    nameEs: row.name_es,
    descriptionEs: row.description_es,
    enabledSolo: row.enabled_solo,
    targetDurationSec: row.target_duration_sec,
    itemsPerSession: row.items_per_session,
  };
}

function parseMcqChoices(
  choices: unknown,
  id: string,
  label: string,
): [string, string, string, string] {
  if (
    !Array.isArray(choices) ||
    choices.length !== 4 ||
    !choices.every((choice) => typeof choice === "string")
  ) {
    throw new Error(`${label} inválido: ${id}`);
  }
  return choices as [string, string, string, string];
}

function parsePoint(
  value: unknown,
): { x: number; y: number } | null {
  if (
    !value ||
    typeof value !== "object" ||
    !Number.isFinite((value as { x?: unknown }).x) ||
    !Number.isFinite((value as { y?: unknown }).y)
  ) {
    return null;
  }
  return {
    x: Number((value as { x: number }).x),
    y: Number((value as { y: number }).y),
  };
}

function parseJuezScene(raw: unknown, id: string): JuezLineaScene {
  if (!raw || typeof raw !== "object") {
    throw new Error(`Juez de Línea inválido: ${id}`);
  }
  const s = raw as Record<string, unknown>;
  const ball = parsePoint(s.ball);
  const attacker = parsePoint(s.attacker);
  const defender = parsePoint(s.defender);
  if (
    !ball ||
    !attacker ||
    !defender ||
    (s.attackDir !== "right" && s.attackDir !== "left")
  ) {
    throw new Error(`Juez de Línea inválido: ${id}`);
  }
  return { ball, attacker, defender, attackDir: s.attackDir };
}

function sessionContentSnapshot(session: SoloSession): unknown[] {
  const items = (session as Record<string, unknown>)[
    GAME_SESSION_KEYS[session.gameSlug]
  ];
  return Array.isArray(items) ? items : [];
}

function sessionFromSnapshot(
  gameSlug: GameSlug,
  content: unknown[],
): Partial<SoloSession> {
  return { [GAME_SESSION_KEYS[gameSlug]]: content } as Partial<SoloSession>;
}

async function bestDailyScore(
  guestId: string,
  challengeDate: string,
): Promise<number | null> {
  // Un solo RTT: join answers ← sessions (antes 2 queries secuenciales).
  const scoreResult = await supabaseAdmin
    .from("solo_answers")
    .select("score, solo_sessions!inner(guest_id, mode, challenge_date)")
    .eq("solo_sessions.guest_id", guestId)
    .eq("solo_sessions.mode", "daily")
    .eq("solo_sessions.challenge_date", challengeDate)
    .order("score", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (scoreResult.error) {
    databaseError("bestDailyScore", scoreResult.error);
  }
  return scoreResult.data?.score ?? null;
}

export const store = {
  async getGuest(id: string): Promise<GuestRecord | null> {
    const result = await supabaseAdmin
      .from("guest_sessions")
      .select("id,nick,created_at,last_seen_at")
      .eq("id", id)
      .maybeSingle();
    if (result.error) databaseError("getGuest", result.error);
    if (!result.data) return null;
    return {
      id: result.data.id,
      nick: result.data.nick,
      createdAt: result.data.created_at,
      lastSeenAt: result.data.last_seen_at,
    };
  },

  async upsertGuest(id: string, nick?: string | null): Promise<GuestRecord> {
    const now = new Date().toISOString();
    const values: { id: string; last_seen_at: string; nick?: string | null } = {
      id,
      last_seen_at: now,
    };
    if (nick !== undefined) values.nick = nick;

    const result = await supabaseAdmin
      .from("guest_sessions")
      .upsert(values, { onConflict: "id" })
      .select("id,nick,created_at,last_seen_at")
      .single();
    if (result.error) {
      databaseError("upsertGuest", result.error);
    }
    return {
      id: result.data.id,
      nick: result.data.nick,
      createdAt: result.data.created_at,
      lastSeenAt: result.data.last_seen_at,
    };
  },

  async listGames(): Promise<GameRecord[]> {
    const cached = fromCache(gamesCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("games")
      .select(
        "slug,name_es,description_es,enabled_solo,target_duration_sec,items_per_session",
      )
      .order("created_at");
    if (result.error) databaseError("listGames", result.error);
    // Ignora slugs retirados que puedan quedar en `games` (ej. leeme_formacion).
    const games = (result.data ?? [])
      .map(mapGame)
      .filter((g): g is GameRecord => g !== null);
    gamesCache = { at: Date.now(), value: games };
    return games;
  },

  async getGame(slug: string): Promise<GameRecord | null> {
    const games = await this.listGames();
    return games.find((g) => g.slug === slug) ?? null;
  },

  async getTriviaPool(): Promise<TriviaQuestion[]> {
    const cached = fromCache(triviaPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("trivia_questions")
      .select("id,prompt,choices,correct_index,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getTriviaPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const choices = parseMcqChoices(row.choices, row.id, "Trivia");
      if (![0, 1, 2, 3].includes(row.correct_index)) {
        throw new Error(`Trivia inválida en la base de datos: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        choices,
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...difficultyField(row.difficulty),
      };
    });
    triviaPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getPrendasPool(): Promise<PrendaCard[]> {
    const cached = fromCache(prendasPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_prendas")
      .select("id,texto,tipo")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getPrendasPool", result.error);
    const pool = (result.data ?? []).map((row) => ({
      id: row.id,
      texto: row.texto,
      tipo: row.tipo as PrendaCard["tipo"],
    }));
    prendasPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getConsignasPool(): Promise<ConsignaCard[]> {
    const cached = fromCache(consignasPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_consignas")
      .select("id,consigna,distractoras")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getConsignasPool", result.error);
    const pool: ConsignaCard[] = [];
    for (const row of result.data ?? []) {
      const d = row.distractoras;
      if (!Array.isArray(d) || d.length !== 3) continue;
      pool.push({
        id: row.id,
        consigna: row.consigna,
        distractoras: [String(d[0]), String(d[1]), String(d[2])],
      });
    }
    consignasPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getEitherOrPool(): Promise<EitherOrItem[]> {
    const cached = fromCache(eitherOrPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("either_or_questions")
      .select("id,prompt,option_a,option_b,correct,fact_note,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getEitherOrPool", result.error);
    const pool = (result.data ?? []).map((row) => ({
      id: row.id,
      prompt: row.prompt,
      optionA: row.option_a,
      optionB: row.option_b,
      correct: row.correct as "A" | "B",
      ...(row.fact_note ? { factNote: row.fact_note } : {}),
      ...difficultyField(row.difficulty),
    }));
    eitherOrPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getClubDnaPool(): Promise<ClubDnaPuzzle[]> {
    const cached = fromCache(clubDnaPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_club_dna")
      .select("id,names,puzzle_type,answer,accepted_aliases,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getClubDnaPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const names = row.names;
      if (!Array.isArray(names) || names.length !== 4) {
        throw new Error(`Club DNA inválido: ${row.id}`);
      }
      const aliases = Array.isArray(row.accepted_aliases)
        ? (row.accepted_aliases as string[])
        : [];
      return {
        id: row.id,
        names: names as [string, string, string, string],
        puzzleType: row.puzzle_type as "who_out" | "what_links",
        answer: row.answer,
        acceptedAliases: aliases,
        ...difficultyField(row.difficulty),
      };
    });
    clubDnaPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getMitoVerdadPool(): Promise<MitoVerdadItem[]> {
    const cached = fromCache(mitoVerdadPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_mito_verdad")
      .select("id,statement,correct,fact_note,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getMitoVerdadPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      if (row.correct !== "mito" && row.correct !== "verdad") {
        throw new Error(`Mito/Verdad inválido: ${row.id}`);
      }
      return {
        id: row.id,
        statement: row.statement,
        correct: row.correct as "mito" | "verdad",
        ...(row.fact_note ? { factNote: row.fact_note } : {}),
        ...difficultyField(row.difficulty),
      };
    });
    mitoVerdadPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getDetectiveCifrasPool(): Promise<DetectiveCifrasItem[]> {
    const cached = fromCache(detectiveCifrasPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_detective_cifras")
      .select("id,prompt,choices,correct_index,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getDetectiveCifrasPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      if (![0, 1, 2, 3].includes(row.correct_index)) {
        throw new Error(`Detective cifras inválido: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        choices: parseMcqChoices(row.choices, row.id, "Detective cifras"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...difficultyField(row.difficulty),
      };
    });
    detectiveCifrasPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getFutAnagramaPool(): Promise<FutAnagramaItem[]> {
    const cached = fromCache(futAnagramaPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_fut_anagrama")
      .select("id,answer,accepted_aliases,hint,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getFutAnagramaPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const aliases = Array.isArray(row.accepted_aliases)
        ? (row.accepted_aliases as string[])
        : [];
      return {
        id: row.id,
        answer: row.answer,
        acceptedAliases: aliases,
        ...(row.hint ? { hint: row.hint } : {}),
        ...difficultyField(row.difficulty),
      };
    });
    futAnagramaPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getApodosPool(): Promise<ApodosItem[]> {
    const cached = fromCache(apodosPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_apodos")
      .select("id,prompt,choices,correct_index,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getApodosPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      if (![0, 1, 2, 3].includes(row.correct_index)) {
        throw new Error(`Apodos inválido: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        choices: parseMcqChoices(row.choices, row.id, "Apodos"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...difficultyField(row.difficulty),
      };
    });
    apodosPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getDobleCondicionPool(): Promise<DobleCondicionItem[]> {
    const cached = fromCache(dobleCondicionPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_doble_condicion")
      .select(
        "id,condition_a,condition_b,choices,correct_index,explain_note,difficulty",
      )
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getDobleCondicionPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      if (![0, 1, 2, 3].includes(row.correct_index)) {
        throw new Error(`Doble condición inválido: ${row.id}`);
      }
      return {
        id: row.id,
        conditionA: row.condition_a,
        conditionB: row.condition_b,
        choices: parseMcqChoices(row.choices, row.id, "Doble condición"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...(row.explain_note ? { explain: row.explain_note } : {}),
        ...difficultyField(row.difficulty),
      };
    });
    dobleCondicionPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getMasMenosPool(): Promise<MasMenosItem[]> {
    const cached = fromCache(masMenosPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_mas_menos")
      .select("id,prompt,value_real,range_min,range_max,unit,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getMasMenosPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const value = Number(row.value_real);
      const min = Number(row.range_min);
      const max = Number(row.range_max);
      if (!Number.isFinite(value) || !Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
        throw new Error(`Más o Menos inválido: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        value,
        min,
        max,
        ...(row.unit ? { unit: String(row.unit) } : {}),
        ...difficultyField(row.difficulty),
      };
    });
    masMenosPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getMemoriaFlashPool(): Promise<MemoriaFlashItem[]> {
    const cached = fromCache(memoriaFlashPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_memoria_flash")
      .select("id,theme,shown,intruder,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getMemoriaFlashPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const shown = row.shown;
      if (
        !Array.isArray(shown) ||
        shown.length !== 4 ||
        !shown.every((s) => typeof s === "string")
      ) {
        throw new Error(`Memoria Flash inválido: ${row.id}`);
      }
      return {
        id: row.id,
        theme: row.theme,
        shown: shown as string[],
        intruder: String(row.intruder),
        ...difficultyField(row.difficulty),
      };
    });
    memoriaFlashPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getQuienSoyPool(): Promise<QuienSoyItem[]> {
    const cached = fromCache(quienSoyPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_quien_soy")
      .select("id,clues,choices,correct_index,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getQuienSoyPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const clues = row.clues;
      if (
        !Array.isArray(clues) ||
        clues.length !== 3 ||
        !clues.every((c) => typeof c === "string") ||
        ![0, 1, 2, 3].includes(row.correct_index)
      ) {
        throw new Error(`Quién Soy inválido: ${row.id}`);
      }
      return {
        id: row.id,
        clues: clues as [string, string, string],
        choices: parseMcqChoices(row.choices, row.id, "Quién Soy"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...difficultyField(row.difficulty),
      };
    });
    quienSoyPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getCadenaTacticaPool(): Promise<CadenaTacticaItem[]> {
    const cached = fromCache(cadenaTacticaPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_cadena_tactica")
      .select("id,prompt,links,choices,correct_index,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getCadenaTacticaPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const links = row.links;
      if (
        !Array.isArray(links) ||
        links.length < 3 ||
        !links.every((l) => typeof l === "string") ||
        !links.includes("?") ||
        ![0, 1, 2, 3].includes(row.correct_index)
      ) {
        throw new Error(`Cadena Táctica inválida: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        links: links as string[],
        choices: parseMcqChoices(row.choices, row.id, "Cadena Táctica"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...difficultyField(row.difficulty),
      };
    });
    cadenaTacticaPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getCamisetaCodigoPool(): Promise<CamisetaCodigoItem[]> {
    const cached = fromCache(camisetaCodigoPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_camiseta_codigo")
      .select("id,pattern,colors,hint,choices,correct_index,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getCamisetaCodigoPool", result.error);
    const patterns = ["solid", "stripes", "hoops", "sash", "band", "halves"];
    const pool = (result.data ?? []).map((row) => {
      const colors = row.colors;
      if (
        !patterns.includes(row.pattern) ||
        !Array.isArray(colors) ||
        colors.length < 1 ||
        !colors.every((c) => typeof c === "string") ||
        ![0, 1, 2, 3].includes(row.correct_index)
      ) {
        throw new Error(`Camiseta en Código inválida: ${row.id}`);
      }
      return {
        id: row.id,
        pattern: row.pattern as CamisetaPattern,
        colors: colors as string[],
        ...(row.hint ? { hint: String(row.hint) } : {}),
        choices: parseMcqChoices(row.choices, row.id, "Camiseta en Código"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...difficultyField(row.difficulty),
      };
    });
    camisetaCodigoPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getCambioDtPool(): Promise<CambioDtItem[]> {
    const cached = fromCache(cambioDtPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_cambio_dt")
      .select(
        "id,situation,formation,lines,choices,correct_index,explain_note,difficulty",
      )
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getCambioDtPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const lines = row.lines;
      if (
        typeof row.situation !== "string" ||
        typeof row.formation !== "string" ||
        !Array.isArray(lines) ||
        lines.length < 2 ||
        !lines.every((n) => Number.isInteger(n) && n >= 1 && n <= 6) ||
        ![0, 1, 2, 3].includes(row.correct_index)
      ) {
        throw new Error(`Cambio de DT inválido: ${row.id}`);
      }
      return {
        id: row.id,
        situation: row.situation,
        formation: row.formation,
        lines: lines as number[],
        choices: parseMcqChoices(row.choices, row.id, "Cambio de DT"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...(row.explain_note ? { explainNote: String(row.explain_note) } : {}),
        ...difficultyField(row.difficulty),
      };
    });
    cambioDtPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getRankeaRachaPool(): Promise<RankeaRachaItem[]> {
    const cached = fromCache(rankeaRachaPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_rankea_racha")
      .select("id,prompt,entries,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getRankeaRachaPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const entries = row.entries;
      const valid =
        Array.isArray(entries) &&
        entries.length === 4 &&
        entries.every(
          (e) =>
            e &&
            typeof e === "object" &&
            typeof (e as RankeaEntry).label === "string" &&
            Number.isFinite((e as RankeaEntry).value),
        );
      if (!valid) {
        throw new Error(`Rankeá la Racha inválido: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        entries: (entries as RankeaEntry[]).map((e) => ({
          label: e.label,
          value: e.value,
        })),
        ...difficultyField(row.difficulty),
      };
    });
    rankeaRachaPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getDecadaLocaPool(): Promise<DecadaLocaItem[]> {
    const cached = fromCache(decadaLocaPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_decada_loca")
      .select("id,prompt,choices,correct_index,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getDecadaLocaPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      if (![0, 1, 2, 3].includes(row.correct_index)) {
        throw new Error(`Década Loca inválida: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        choices: parseMcqChoices(row.choices, row.id, "Década Loca"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...difficultyField(row.difficulty),
      };
    });
    decadaLocaPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getVarMentalPool(): Promise<VarMentalItem[]> {
    const cached = fromCache(varMentalPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_var_mental")
      .select("id,prompt,correct,fact_note,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getVarMentalPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      if (row.correct !== "valido" && row.correct !== "anulado") {
        throw new Error(`VAR Mental inválido: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        correct: row.correct,
        ...(row.fact_note ? { factNote: String(row.fact_note) } : {}),
        ...difficultyField(row.difficulty),
      };
    });
    varMentalPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getJuezLineaPool(): Promise<JuezLineaItem[]> {
    const cached = fromCache(juezLineaPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_juez_linea")
      .select("id,prompt,scene,choices,correct_index,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getJuezLineaPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const scene = parseJuezScene(row.scene, row.id);
      if (![0, 1, 2, 3].includes(row.correct_index)) {
        throw new Error(`Juez de Línea inválido: ${row.id}`);
      }
      return {
        id: row.id,
        prompt: row.prompt,
        scene,
        choices: parseMcqChoices(row.choices, row.id, "Juez de Línea"),
        correctIndex: row.correct_index as 0 | 1 | 2 | 3,
        ...difficultyField(row.difficulty),
      };
    });
    juezLineaPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getAtajaPenalPool(): Promise<AtajaPenalItem[]> {
    const cached = fromCache(atajaPenalPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_ataja_penal")
      .select("id,correct_zone,window_ms,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getAtajaPenalPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      if (
        !Number.isInteger(row.correct_zone) ||
        row.correct_zone < 0 ||
        row.correct_zone > 5 ||
        !Number.isInteger(row.window_ms) ||
        row.window_ms < 600
      ) {
        throw new Error(`Atajá el Penal inválido: ${row.id}`);
      }
      return {
        id: row.id,
        correctZone: row.correct_zone as number,
        windowMs: row.window_ms as number,
        ...difficultyField(row.difficulty),
      };
    });
    atajaPenalPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getGolazoExactoPool(): Promise<GolazoExactoItem[]> {
    const cached = fromCache(golazoExactoPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_golazo_exacto")
      .select("id,target,sweet_width,cycle_ms,difficulty")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getGolazoExactoPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      if (
        !Number.isInteger(row.target) ||
        row.target < 0 ||
        row.target > 100 ||
        !Number.isInteger(row.sweet_width) ||
        row.sweet_width < 4 ||
        !Number.isInteger(row.cycle_ms) ||
        row.cycle_ms < 600
      ) {
        throw new Error(`Golazo Exacto inválido: ${row.id}`);
      }
      return {
        id: row.id,
        target: row.target as number,
        sweetWidth: row.sweet_width as number,
        cycleMs: row.cycle_ms as number,
        ...difficultyField(row.difficulty),
      };
    });
    golazoExactoPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async getDailyChallenge(
    challengeDate: string,
  ): Promise<DailyChallengeRecord | null> {
    const cached = fromCache(dailyChallengeCache);
    if (cached && cached.challengeDate === challengeDate) return cached;
    const result = await supabaseAdmin
      .from("daily_challenges")
      .select("challenge_date,game_slug,seed_hash,timezone")
      .eq("challenge_date", challengeDate)
      .maybeSingle();
    if (result.error) databaseError("getDailyChallenge", result.error);
    if (!result.data) return null;
    const challenge = {
      challengeDate: result.data.challenge_date,
      gameSlug: asGameSlug(result.data.game_slug),
      seedHash: result.data.seed_hash,
      timezone: result.data.timezone,
    };
    dailyChallengeCache = { at: Date.now(), value: challenge };
    return challenge;
  },

  async createDailyChallenge(
    challenge: DailyChallengeRecord,
  ): Promise<DailyChallengeRecord> {
    const result = await supabaseAdmin
      .from("daily_challenges")
      .insert({
        challenge_date: challenge.challengeDate,
        game_slug: challenge.gameSlug,
        seed_hash: challenge.seedHash,
        timezone: challenge.timezone,
      })
      .select("challenge_date,game_slug,seed_hash,timezone")
      .single();
    if (result.error?.code === "23505") {
      const existing = await this.getDailyChallenge(challenge.challengeDate);
      if (existing) return existing;
    }
    if (result.error) databaseError("createDailyChallenge", result.error);
    const created = {
      challengeDate: result.data.challenge_date,
      gameSlug: asGameSlug(result.data.game_slug),
      seedHash: result.data.seed_hash,
      timezone: result.data.timezone,
    };
    dailyChallengeCache = { at: Date.now(), value: created };
    return created;
  },

  async createSession(session: SoloSession): Promise<void> {
    const result = await supabaseAdmin.from("solo_sessions").insert({
      id: session.id,
      guest_id: session.guestId,
      mode: session.mode,
      game_slug: session.gameSlug,
      challenge_date: session.challengeDate ?? null,
      difficulty: session.difficulty ?? null,
      content_snapshot: sessionContentSnapshot(session),
      started_at: new Date(session.startedAt).toISOString(),
      ends_at: new Date(session.endsAt).toISOString(),
    });
    if (result.error) databaseError("createSession", result.error);
  },

  async getSession(id: string): Promise<SoloSession | null> {
    const result = await supabaseAdmin
      .from("solo_sessions")
      .select(
        "id,guest_id,mode,game_slug,challenge_date,difficulty,content_snapshot,started_at,ends_at,submitted",
      )
      .eq("id", id)
      .maybeSingle();
    if (result.error) databaseError("getSession", result.error);
    if (!result.data) return null;

    const gameSlug = asGameSlug(result.data.game_slug);
    const content = result.data.content_snapshot;
    if (!Array.isArray(content)) {
      throw new Error("La sesión tiene contenido inválido.");
    }
    return {
      id: result.data.id,
      guestId: result.data.guest_id,
      mode: result.data.mode as "practice" | "daily",
      gameSlug,
      startedAt: new Date(result.data.started_at).getTime(),
      endsAt: new Date(result.data.ends_at).getTime(),
      submitted: result.data.submitted,
      ...(result.data.challenge_date
        ? { challengeDate: result.data.challenge_date }
        : {}),
      ...difficultyField(result.data.difficulty),
      ...sessionFromSnapshot(gameSlug, content),
    };
  },

  async saveSubmission(
    session: SoloSession,
    answers: unknown[],
    result: { score: number; correct: number; total: number },
    durationMs: number,
  ): Promise<string> {
    const insertResult = await supabaseAdmin
      .from("solo_answers")
      .insert({
        session_id: session.id,
        answers,
        score: result.score,
        duration_ms: durationMs,
        correct_count: result.correct,
        total_count: result.total,
      })
      .select("id")
      .single();
    if (insertResult.error?.code === "23505") {
      throw new ApiError(
        "ALREADY_SUBMITTED",
        "Esta partida ya se envió.",
        409,
      );
    }
    if (insertResult.error) {
      databaseError("saveSubmission.answer", insertResult.error);
    }

    const updateResult = await supabaseAdmin
      .from("solo_sessions")
      .update({
        submitted: true,
        submitted_at: new Date().toISOString(),
      })
      .eq("id", session.id)
      .eq("submitted", false);
    if (updateResult.error) {
      databaseError("saveSubmission.session", updateResult.error);
    }
    return insertResult.data.id;
  },

  async getImpostorWordPool(): Promise<ImpostorWordRecord[]> {
    const cached = fromCache(impostorWordPoolCache);
    if (cached) return cached;
    const result = await supabaseAdmin
      .from("content_impostor_words")
      .select("id,word,category")
      .eq("active", true)
      .order("id");
    if (result.error) databaseError("getImpostorWordPool", result.error);
    const pool = (result.data ?? []).map((row) => {
      const word = String(row.word ?? "").trim();
      if (!row.id || word.length < 2) {
        throw new Error(`Palabra Impostor inválida: ${row.id}`);
      }
      return {
        id: row.id as string,
        word,
        category: row.category ? String(row.category) : null,
      };
    });
    impostorWordPoolCache = { at: Date.now(), value: pool };
    return pool;
  },

  async bestDailyScore(
    guestId: string,
    challengeDate: string,
  ): Promise<number | null> {
    return bestDailyScore(guestId, challengeDate);
  },

  async countPracticeInLastHour(guestId: string): Promise<number> {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const result = await supabaseAdmin
      .from("solo_sessions")
      .select("id", { count: "exact", head: true })
      .eq("guest_id", guestId)
      .eq("mode", "practice")
      .gte("started_at", since);
    if (result.error) {
      databaseError("countPracticeInLastHour", result.error);
    }
    return result.count ?? 0;
  },
};

export const PRACTICE_LIMIT_PER_HOUR = 40;
