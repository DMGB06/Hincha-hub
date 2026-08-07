import { seededShuffle } from "@/domain/games/shuffle";

const DAILY_TZ = "America/Bogota";
export const GAME_ROTATION = [
  "trivia_speed",
  "either_or",
  "club_dna",
  "mito_verdad",
  "detective_cifras",
  "fut_anagrama",
  "apodos_cruzados",
  "doble_condicion",
  "mas_menos",
  "memoria_flash",
  "quien_soy",
  "cadena_tactica",
  "camiseta_codigo",
  "cambio_dt",
  "rankea_racha",
  "decada_loca",
  "var_mental",
  "juez_linea",
  "golazo_exacto",
  // ataja_penal queda afuera del Daily: su público incluye la zona
  // correcta de antemano (ver src/domain/games/ataja-penal.ts), así que
  // un cliente scripteado se garantiza puntaje perfecto sin jugar. Eso es
  // tolerable en Practice (puntaje personal, nadie más lo ve) pero
  // corrompería el leaderboard compartido del Daily.
] as const;

export type DailyGameSlug = (typeof GAME_ROTATION)[number];

/** Fecha civil YYYY-MM-DD en America/Bogota */
export function challengeDateInBogota(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DAILY_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function dailyTimezone(): string {
  return DAILY_TZ;
}

/** hash simple determinista (FNV-1a) → hex */
export function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function dailySeedHash(challengeDate: string, gameSlug: string): string {
  return fnv1aHex(`${challengeDate}:${gameSlug}`);
}

/** Época fija del proyecto para numerar los días del ciclo daily. */
const DAILY_EPOCH = "2026-01-01";

function utcMsOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Días civiles transcurridos desde la época (puede ser negativo). */
function dayNumber(challengeDate: string): number {
  return Math.round((utcMsOf(challengeDate) - utcMsOf(DAILY_EPOCH)) / 86_400_000);
}

/** Orden de juegos del ciclo `cycle`: permutación determinista de la rotación. */
function cycleOrder(cycle: number): DailyGameSlug[] {
  return seededShuffle([...GAME_ROTATION], `daily-cycle:${cycle}`);
}

/**
 * Daily en ciclo garantizado: en cada ventana de N días (alineada a la época)
 * salen los N juegos exactamente una vez, con orden distinto por ciclo.
 * Además, si el primer juego de un ciclo coincide con el último del anterior,
 * se permuta con el segundo para no repetir juego en días consecutivos.
 */
export function pickDailyGame(challengeDate: string): DailyGameSlug {
  const n = GAME_ROTATION.length;
  const day = dayNumber(challengeDate);
  const cycle = Math.floor(day / n);
  const order = cycleOrder(cycle);
  if (n > 2 && order[0] === cycleOrder(cycle - 1)[n - 1]) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order[((day % n) + n) % n];
}

/** Elige `count` índices únicos de un pool usando seed */
export function pickIndices(seed: string, poolSize: number, count: number): number[] {
  if (poolSize <= 0) return [];
  const n = Math.min(count, poolSize);
  const used = new Set<number>();
  const out: number[] = [];
  let i = 0;
  while (out.length < n && i < poolSize * 5) {
    const h = Number.parseInt(fnv1aHex(`${seed}:idx:${i}`), 16);
    const idx = h % poolSize;
    if (!used.has(idx)) {
      used.add(idx);
      out.push(idx);
    }
    i++;
  }
  return out;
}
