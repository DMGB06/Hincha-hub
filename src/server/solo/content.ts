export const GAME_SLUGS = ["trivia_speed", "either_or", "club_dna"] as const;

export type GameSlug = (typeof GAME_SLUGS)[number];
