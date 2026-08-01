export const ROOM_PHASES = [
  "lobby",
  "countdown",
  "playing",
  "round_results",
  "party",
  "role_reveal",
  "clue_turns",
  "discussion",
  "voting",
  "vote_results",
  "final_guess",
  "finished",
] as const;

export type RoomPhase = (typeof ROOM_PHASES)[number];

export const DURABLE_ROOM_STATUSES = [
  "lobby",
  "playing",
  "finished",
  "expired",
] as const;

export type DurableRoomStatus = (typeof DURABLE_ROOM_STATUSES)[number];

export const MESA_GAME_SLUGS = [
  "trivia_speed",
  "either_or",
  "club_dna",
] as const;

export type MesaGameSlug = (typeof MESA_GAME_SLUGS)[number];

export const MAX_PLAYERS = 8;
export const MIN_PLAYERS_TO_START = 2;
export const EMPTY_TTL_MS = 10 * 60 * 1000;
export const COUNTDOWN_MS = 3_000;
export const RESULTS_DISPLAY_MS = 5_000;

export const REACTION_IDS = [
  "fire",
  "laugh",
  "clap",
  "shock",
  "ball",
  "skull",
] as const;

export type ReactionId = (typeof REACTION_IDS)[number];

export function isReactionId(value: string): value is ReactionId {
  return (REACTION_IDS as readonly string[]).includes(value);
}

export function durableStatusFromPhase(phase: RoomPhase): DurableRoomStatus {
  if (phase === "finished") return "finished";
  if (phase === "lobby") return "lobby";
  return "playing";
}
