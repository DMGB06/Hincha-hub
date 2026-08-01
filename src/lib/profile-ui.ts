import type { MedalKey } from "@/domain/profile/progression";

export const GAME_OPTIONS = [
  { slug: "trivia_speed", label: "Trivia Speed" },
  { slug: "either_or", label: "Este o Aquel" },
  { slug: "club_dna", label: "Club DNA" },
  { slug: "mito_verdad", label: "Mito o Verdad" },
  { slug: "detective_cifras", label: "Detective de Cifras" },
  { slug: "fut_anagrama", label: "Fut-Anagrama" },
  { slug: "apodos_cruzados", label: "Apodos Cruzados" },
  { slug: "doble_condicion", label: "Doble Condición" },
  { slug: "mas_menos", label: "Más o Menos" },
  { slug: "memoria_flash", label: "Memoria Flash" },
  { slug: "quien_soy", label: "¿Quién Soy?" },
  { slug: "cadena_tactica", label: "Cadena Táctica" },
  { slug: "camiseta_codigo", label: "Camiseta en Código" },
  { slug: "cambio_dt", label: "Cambio de DT" },
  { slug: "rankea_racha", label: "Rankeá la Racha" },
  { slug: "decada_loca", label: "Década Loca" },
  { slug: "var_mental", label: "VAR Mental" },
  { slug: "juez_linea", label: "Juez de Línea" },
  { slug: "ataja_penal", label: "Atajá el Penal" },
  { slug: "golazo_exacto", label: "Golazo Exacto" },
] as const;

export type RankingsGameSlug = (typeof GAME_OPTIONS)[number]["slug"];

export const PASSWORD_HINT =
  "Mín. 8 caracteres, mayúscula, minúscula, número y símbolo. Sin correo: si olvidás la contraseña, no hay forma de recuperarla.";

const MEDAL_LABELS: Record<MedalKey, string> = {
  first_publish: "Primera publicación",
  daily_3_streak: "Racha de 3 Daily",
  score_1000: "Mil puntos",
};

export function gameLabel(slug: string): string {
  return GAME_OPTIONS.find((g) => g.slug === slug)?.label ?? slug;
}

export function medalLabel(key: MedalKey): string {
  return MEDAL_LABELS[key] ?? key;
}

export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Progress toward next level (100 XP per level after 1). */
export function xpProgress(xp: number): {
  current: number;
  next: number;
  pct: number;
} {
  const current = Math.max(0, xp) % 100;
  return { current, next: 100, pct: Math.min(100, current) };
}
