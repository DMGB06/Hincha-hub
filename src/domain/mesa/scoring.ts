/** Puntos de mesa por puesto (1-index). Empates comparten el mismo placement/points. */
const POINTS_BY_PLACE = [5, 3, 2, 1] as const;

export type RoundEntry = {
  memberId: string;
  rawScore: number;
  answeredMs: number | null;
  timedOut: boolean;
};

export type PlacementResult = {
  memberId: string;
  placement: number;
  points: number;
  rawScore: number;
  answeredMs: number | null;
};

export function pointsForPlacement(placement: number): number {
  if (placement < 1) return 0;
  if (placement > POINTS_BY_PLACE.length) return 1;
  return POINTS_BY_PLACE[placement - 1];
}

/**
 * Orden: timedOut/no jugó al fondo (0 pts).
 * Luego rawScore DESC, answeredMs ASC (más rápido gana el desempate de raw tie? —
 * para placement: empates exactos de rawScore + answeredMs + timedOut comparten puesto.
 * Si raw igual pero answeredMs distinto, el más rápido queda delante.
 */
export function rankRound(entries: RoundEntry[]): PlacementResult[] {
  const sorted = [...entries].sort((a, b) => {
    if (a.timedOut !== b.timedOut) return a.timedOut ? 1 : -1;
    if (a.rawScore !== b.rawScore) return b.rawScore - a.rawScore;
    const am = a.answeredMs ?? Number.MAX_SAFE_INTEGER;
    const bm = b.answeredMs ?? Number.MAX_SAFE_INTEGER;
    return am - bm;
  });

  const results: PlacementResult[] = [];
  let i = 0;
  while (i < sorted.length) {
    const cur = sorted[i];
    if (cur.timedOut) {
      results.push({
        memberId: cur.memberId,
        placement: sorted.length,
        points: 0,
        rawScore: cur.rawScore,
        answeredMs: cur.answeredMs,
      });
      i++;
      continue;
    }

    let j = i + 1;
    while (
      j < sorted.length &&
      !sorted[j].timedOut &&
      sorted[j].rawScore === cur.rawScore &&
      (sorted[j].answeredMs ?? null) === (cur.answeredMs ?? null)
    ) {
      j++;
    }

    const placement = i + 1;
    const points = pointsForPlacement(placement);
    for (let k = i; k < j; k++) {
      results.push({
        memberId: sorted[k].memberId,
        placement,
        points,
        rawScore: sorted[k].rawScore,
        answeredMs: sorted[k].answeredMs,
      });
    }
    i = j;
  }

  return results;
}
