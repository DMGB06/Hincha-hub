export type VoteTarget = string | "SKIP";

export type VoteResolution =
  | { ejectedMemberId: null; reason: "skip" | "tie" | "no_votes" }
  | { ejectedMemberId: string; reason: "majority" };

export function resolveImpostorVotes(
  votes: Record<string, VoteTarget>,
  livingMemberIds: readonly string[],
): VoteResolution {
  const living = new Set(livingMemberIds);
  const tallies = new Map<VoteTarget, number>();

  for (const [voterId, target] of Object.entries(votes)) {
    if (!living.has(voterId)) continue;
    if (target !== "SKIP" && !living.has(target)) continue;
    tallies.set(target, (tallies.get(target) ?? 0) + 1);
  }

  if (tallies.size === 0) {
    return { ejectedMemberId: null, reason: "no_votes" };
  }

  let bestTarget: VoteTarget | null = null;
  let bestCount = -1;
  let tied = false;
  for (const [target, count] of tallies) {
    if (count > bestCount) {
      bestTarget = target;
      bestCount = count;
      tied = false;
    } else if (count === bestCount) {
      tied = true;
    }
  }

  if (tied || bestTarget === null) {
    return { ejectedMemberId: null, reason: "tie" };
  }
  if (bestTarget === "SKIP") {
    return { ejectedMemberId: null, reason: "skip" };
  }
  return { ejectedMemberId: bestTarget, reason: "majority" };
}

export function allLivingVoted(
  votes: Record<string, VoteTarget>,
  livingMemberIds: readonly string[],
): boolean {
  return livingMemberIds.every((id) => votes[id] !== undefined);
}
