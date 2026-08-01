import {
  DEFAULT_AVATAR_LOOK,
  parseAvatarLook,
  type AvatarLook,
} from "@/domain/avatar";

/** Look efectivo para UI: guardado o default. */
export function resolveAvatarLook(
  avatarLook: AvatarLook | null | undefined,
): AvatarLook {
  return avatarLook ?? DEFAULT_AVATAR_LOOK;
}

/** Parsea jsonb de DB; si está corrupto → null (no tumba el perfil). */
export function parseStoredAvatarLook(raw: unknown): AvatarLook | null {
  if (raw == null) return null;
  const parsed = parseAvatarLook(raw);
  return parsed.ok ? parsed.look : null;
}
