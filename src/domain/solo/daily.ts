const DAILY_TZ = "America/Bogota";
const GAME_ROTATION = ["trivia_speed", "either_or"] as const;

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

export function pickDailyGame(challengeDate: string): DailyGameSlug {
  const h = Number.parseInt(fnv1aHex(`game:${challengeDate}`), 16);
  return GAME_ROTATION[h % GAME_ROTATION.length];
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
