import { validateProfileAlias } from "@/domain/profile/alias";
import {
  validatePassword,
  validatePasswordForLogin,
} from "@/domain/profile/password";
import type { SubmissionMode } from "@/domain/profile/progression";
import {
  validateAvatarLookForPlayer,
  type AvatarLook,
} from "@/domain/avatar";
import { ApiError } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { getServerAvatarCatalog } from "@/server/avatar/catalog";
import { profileStore } from "@/server/profile/store";
import { GAME_SLUGS, type GameSlug } from "@/server/solo/content";
import { store } from "@/server/store";

const AVATAR_KEY_PATTERN = /^[a-z0-9_-]{1,32}$/;
const MAX_AVATAR_LOOK_JSON_CHARS = 6000;

function validateAvatarKey(value: string | null): string | null {
  if (value !== null && !AVATAR_KEY_PATTERN.test(value)) {
    throw new ApiError("VALIDATION", "El avatar no es válido.", 400);
  }
  return value;
}

function requireAvatarLook(
  raw: unknown,
  ctx: {
    level: number;
    medalKeys: readonly string[];
    dailyStreak: number;
  },
): AvatarLook {
  const jsonSize = JSON.stringify(raw ?? null).length;
  if (jsonSize > MAX_AVATAR_LOOK_JSON_CHARS) {
    throw new ApiError(
      "VALIDATION",
      "El look del avatar es demasiado grande.",
      400,
    );
  }
  const result = validateAvatarLookForPlayer(
    raw,
    getServerAvatarCatalog(),
    ctx,
  );
  if (!result.ok) {
    throw new ApiError("VALIDATION", result.reason, 400);
  }
  return result.look;
}

function safeLimit(raw: string | null, fallback: number): number {
  if (raw === null || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    throw new ApiError("VALIDATION", "El límite no es válido.", 400);
  }
  return Math.min(value, 50);
}

function requireAlias(raw: string): string {
  const result = validateProfileAlias(raw);
  if (!result.ok) throw new ApiError("VALIDATION", result.reason, 400);
  return result.alias;
}

function requirePassword(raw: string): string {
  const result = validatePassword(raw);
  if (!result.ok) throw new ApiError("VALIDATION", result.reason, 400);
  return result.password;
}

function requireLoginPassword(raw: string): string {
  const result = validatePasswordForLogin(raw);
  if (!result.ok) throw new ApiError("VALIDATION", result.reason, 400);
  return result.password;
}

export async function createProfile(
  guestId: string,
  input: {
    alias: string;
    password: string;
    avatarKey?: string | null;
    acceptLegal?: boolean;
    ageConfirmed?: boolean;
  },
) {
  if (!input.acceptLegal || !input.ageConfirmed) {
    throw new ApiError(
      "NO_RECOVERY_NOT_ACCEPTED",
      "Debés aceptar Privacidad/Términos y confirmar la edad.",
      400,
    );
  }
  const existing = await profileStore.getProfileByGuestId(guestId, true);
  if (existing) {
    throw new ApiError(
      "PROFILE_ALREADY_EXISTS",
      existing.deletedAt
        ? "Este navegador ya usó su perfil. Cerrá sesión o borrá el perfil anterior."
        : "Este perfil ya existe. Iniciá sesión con tu usuario y contraseña.",
      409,
    );
  }
  const passwordHash = await hashPassword(requirePassword(input.password));
  const alias = requireAlias(input.alias);
  const { profile, publishedScores } = await profileStore.createProfile(
    guestId,
    alias,
    validateAvatarKey(input.avatarKey ?? null),
    passwordHash,
  );
  // El nick de guest = alias de cuenta, para Solo/mesas no pidan otro nombre.
  await store.upsertGuest(guestId, alias);
  return { ...profile, publishedScores };
}

export async function loginProfile(input: {
  alias: string;
  password: string;
}) {
  const alias = requireAlias(input.alias);
  const password = requireLoginPassword(input.password);
  const auth = await profileStore.getAuthByAlias(alias);
  if (!auth || !(await verifyPassword(password, auth.passwordHash))) {
    throw new ApiError(
      "UNAUTHORIZED",
      "Usuario o contraseña incorrectos.",
      401,
    );
  }
  await store.upsertGuest(auth.profile.guestId, auth.profile.alias);
  return auth.profile;
}

export async function checkAliasAvailable(raw: string): Promise<{
  alias: string;
  available: boolean;
}> {
  const alias = requireAlias(raw);
  const taken = await profileStore.isAliasTaken(alias);
  return { alias, available: !taken };
}

export async function getMyProfile(guestId: string) {
  const profile = await profileStore.getProfileDetails(guestId);
  if (!profile) {
    throw new ApiError("PROFILE_NOT_FOUND", "No encontramos tu perfil.", 404);
  }
  return profile;
}

export async function updateMyProfile(
  guestId: string,
  input: {
    alias?: string;
    avatarKey?: string | null;
    avatarLook?: unknown;
  },
) {
  const details = await profileStore.getProfileDetails(guestId);
  if (!details) {
    throw new ApiError("PROFILE_NOT_FOUND", "No encontramos tu perfil.", 404);
  }
  if (
    input.alias === undefined &&
    input.avatarKey === undefined &&
    input.avatarLook === undefined
  ) {
    throw new ApiError("VALIDATION", "No hay cambios para guardar.", 400);
  }
  const updated = await profileStore.updateProfile(details.id, {
    ...(input.alias !== undefined ? { alias: requireAlias(input.alias) } : {}),
    ...(input.avatarKey !== undefined
      ? { avatarKey: validateAvatarKey(input.avatarKey) }
      : {}),
    ...(input.avatarLook !== undefined
      ? {
          avatarLook: requireAvatarLook(input.avatarLook, {
            level: details.level,
            medalKeys: details.medals.map((m) => m.medalKey),
            dailyStreak: details.streak.dailyStreak,
          }),
        }
      : {}),
  });
  if (!updated) {
    throw new ApiError("PROFILE_NOT_FOUND", "No encontramos tu perfil.", 404);
  }
  return updated;
}

export async function deleteMyProfile(guestId: string) {
  const profile = await profileStore.getProfileByGuestId(guestId);
  if (!profile) {
    throw new ApiError("PROFILE_NOT_FOUND", "No encontramos tu perfil.", 404);
  }
  if (!(await profileStore.deleteProfile(profile.id))) {
    throw new ApiError("PROFILE_NOT_FOUND", "No encontramos tu perfil.", 404);
  }
  return { deleted: true };
}

export async function getMyHistory(guestId: string, rawLimit: string | null) {
  const profile = await profileStore.getProfileByGuestId(guestId);
  if (!profile) {
    throw new ApiError("PROFILE_NOT_FOUND", "No encontramos tu perfil.", 404);
  }
  return profileStore.getHistory(guestId, safeLimit(rawLimit, 20));
}

export async function listLeaderboard(
  gameSlugRaw: string,
  rawLimit: string | null,
) {
  if (!GAME_SLUGS.includes(gameSlugRaw as GameSlug)) {
    throw new ApiError("VALIDATION", "Juego no válido.", 400);
  }
  return profileStore.listLeaderboard(
    gameSlugRaw as GameSlug,
    safeLimit(rawLimit, 20),
  );
}

export async function attachProfileSubmission(input: {
  guestId: string;
  answerId: string;
  mode: SubmissionMode;
  gameSlug: GameSlug;
  score: number;
  durationMs: number;
  challengeDate?: string;
}) {
  return profileStore.attachSubmission(input);
}
