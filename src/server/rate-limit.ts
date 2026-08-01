import { ApiError } from "@/lib/api";

export type RateLimitOptions = {
  /** Logical bucket name (e.g. rooms.create). */
  key: string;
  /** Max hits inside the window. */
  limit: number;
  /** Window length in ms. */
  windowMs: number;
  /** Now override for tests. */
  now?: number;
};

type Bucket = {
  resetAt: number;
  count: number;
};

const buckets = new Map<string, Bucket>();

/** Test/helper: wipe in-memory state. */
export function resetRateLimitState() {
  buckets.clear();
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Defaults: practical per-instance limits (Vercel/PartyKit have no shared Redis). */
export const RATE_LIMITS = {
  guestSession: {
    limit: parsePositiveInt(process.env.RL_GUEST_SESSION, 30),
    windowMs: 60_000,
  },
  guestNick: {
    limit: parsePositiveInt(process.env.RL_GUEST_NICK, 20),
    windowMs: 60_000,
  },
  roomsCreate: {
    limit: parsePositiveInt(process.env.RL_ROOMS_CREATE, 10),
    windowMs: 60_000,
  },
  roomsJoin: {
    limit: parsePositiveInt(process.env.RL_ROOMS_JOIN, 30),
    windowMs: 60_000,
  },
  roomsPreview: {
    limit: parsePositiveInt(process.env.RL_ROOMS_PREVIEW, 60),
    windowMs: 60_000,
  },
  authLogin: {
    limit: parsePositiveInt(process.env.RL_AUTH_LOGIN, 10),
    windowMs: 60_000,
  },
  profileCreate: {
    limit: parsePositiveInt(process.env.RL_PROFILE_CREATE, 5),
    windowMs: 60_000,
  },
  aliasCheck: {
    limit: parsePositiveInt(process.env.RL_ALIAS_CHECK, 40),
    windowMs: 60_000,
  },
  practiceStart: {
    limit: parsePositiveInt(process.env.RL_PRACTICE_START, 60),
    windowMs: 60_000,
  },
  soloSubmit: {
    limit: parsePositiveInt(process.env.RL_SOLO_SUBMIT, 30),
    windowMs: 60_000,
  },
  bootstrap: {
    limit: parsePositiveInt(process.env.RL_BOOTSTRAP, 40),
    windowMs: 60_000,
  },
  dailyStart: {
    limit: parsePositiveInt(process.env.RL_DAILY_START, 20),
    windowMs: 60_000,
  },
  dailyInfo: {
    limit: parsePositiveInt(process.env.RL_DAILY_INFO, 60),
    windowMs: 60_000,
  },
  catalog: {
    limit: parsePositiveInt(process.env.RL_CATALOG, 60),
    windowMs: 60_000,
  },
  me: {
    limit: parsePositiveInt(process.env.RL_ME, 60),
    windowMs: 60_000,
  },
  meHistory: {
    limit: parsePositiveInt(process.env.RL_ME_HISTORY, 30),
    windowMs: 60_000,
  },
  leaderboard: {
    limit: parsePositiveInt(process.env.RL_LEADERBOARD, 60),
    windowMs: 60_000,
  },
  internalApi: {
    limit: parsePositiveInt(process.env.RL_INTERNAL_API, 300),
    windowMs: 60_000,
  },
  avatarCatalog: {
    limit: parsePositiveInt(process.env.RL_AVATAR_CATALOG, 120),
    windowMs: 60_000,
  },
} as const;

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

/**
 * Sliding fixed-window counter. Returns remaining hits after this call.
 * Throws ApiError RATE_LIMITED when over limit.
 */
export function consumeRateLimit(
  identity: string,
  options: RateLimitOptions,
): { remaining: number; resetAt: number } {
  const now = options.now ?? Date.now();
  const bucketKey = `${options.key}:${identity}`;
  let bucket = buckets.get(bucketKey);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { resetAt: now + options.windowMs, count: 0 };
    buckets.set(bucketKey, bucket);
  }
  bucket.count += 1;
  if (bucket.count > options.limit) {
    throw new ApiError(
      "RATE_LIMITED",
      "Demasiados intentos. Esperá un momento.",
      429,
    );
  }
  return {
    remaining: Math.max(0, options.limit - bucket.count),
    resetAt: bucket.resetAt,
  };
}

export function enforceRateLimit(
  req: Request,
  bucket: keyof typeof RATE_LIMITS,
  extraIdentity?: string | null,
) {
  const cfg = RATE_LIMITS[bucket];
  const ip = clientIp(req);
  const identity = extraIdentity ? `${ip}:${extraIdentity}` : ip;
  return consumeRateLimit(identity, {
    key: bucket,
    limit: cfg.limit,
    windowMs: cfg.windowMs,
  });
}
