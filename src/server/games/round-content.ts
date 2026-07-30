import { pickIndices } from "@/domain/solo/daily";
import { toPublicEitherOr, type EitherOrItem } from "@/domain/games/either-or";
import { toPublicTrivia, type TriviaQuestion } from "@/domain/games/trivia";
import {
  toPublicClubDna,
  type ClubDnaPuzzle,
} from "@/domain/games/club-dna";
import type { MesaGameSlug } from "@/domain/mesa/phases";
import { store } from "@/server/store";

export async function buildPublicRoundItems(
  gameSlug: MesaGameSlug,
  seed: string,
  count: number,
): Promise<{ publicItems: unknown[]; privateItems: unknown[] }> {
  if (gameSlug === "trivia_speed") {
    const pool = await store.getTriviaPool();
    const idxs = pickIndices(seed, pool.length, count);
    const privateItems = idxs.map((i) => pool[i]) as TriviaQuestion[];
    return {
      privateItems,
      publicItems: privateItems.map(toPublicTrivia),
    };
  }
  if (gameSlug === "either_or") {
    const pool = await store.getEitherOrPool();
    const idxs = pickIndices(seed, pool.length, count);
    const privateItems = idxs.map((i) => pool[i]) as EitherOrItem[];
    return {
      privateItems,
      publicItems: privateItems.map(toPublicEitherOr),
    };
  }
  const pool = await store.getClubDnaPool();
  const idxs = pickIndices(seed, pool.length, Math.max(1, count));
  const privateItems = idxs.map((i) => pool[i]) as ClubDnaPuzzle[];
  return {
    privateItems,
    publicItems: privateItems.map(toPublicClubDna),
  };
}
