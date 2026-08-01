export type AvatarMotion = "none" | "idle" | "celebrate";

/** Clase CSS para el wrapper de motion del avatar. */
export function avatarMotionClass(motion: AvatarMotion): string {
  if (motion === "none") return "hh-avatar-motion";
  return `hh-avatar-motion hh-avatar-motion--${motion}`;
}

/**
 * Resuelve motion efectiva respetando reduced-motion.
 * `celebrate` se mantiene incluso con reduced-motion: es una animación corta
 * que el usuario dispara explícitamente (botón Festejar / guardar), no
 * movimiento decorativo continuo como el idle.
 */
export function resolveAvatarMotion(
  requested: AvatarMotion,
  prefersReducedMotion: boolean,
): AvatarMotion {
  if (prefersReducedMotion && requested === "idle") return "none";
  return requested;
}
