import type { IAutoMovieCompilerUndecided } from "@automovie/interface";

import type { CollisionFreeCandidateOutcome } from "./CollisionFreeCandidateOutcome";
import type { ICollisionFreeStepSizeResult } from "./ICollisionFreeStepSizeResult";
import { findEarliestImpact } from "./findEarliestImpact";

/**
 * Compute the largest certified collision-free step fraction `alphaMax in [0, 1]`
 * across a list of candidate pairs, each asked only up to the earliest impact so far.
 */
export function collisionFreeStepSize(
  count: number,
  evaluate: (index: number, tmax: number) => CollisionFreeCandidateOutcome,
  initialMax: number = 1,
): ICollisionFreeStepSizeResult {
  const most: number = initialMax > 0
    ? initialMax < 1
      ? initialMax
      : 1
    : 0;
  if (most === 0) return { alphaMax: 0, status: "clear" };

  let undecided: IAutoMovieCompilerUndecided | undefined;
  const { end, index } = findEarliestImpact<number>(
    count,
    0,
    most,
    (i, tmax) => {
      const outcome: CollisionFreeCandidateOutcome = evaluate(i, tmax);
      if (outcome.status === "undecided") undecided ??= outcome.verdict;
      return outcome.status === "hit" ? outcome.toi : null;
    },
    (toi) => toi,
  );
  // A known impact at the begin settles the step whatever else is unresolved.
  if (undecided !== undefined && end > 0)
    return {
      // No lower bound was supplied by the unresolved candidate.
      alphaMax: 0,
      status: "undecided",
      ...(index !== null ? { hitIndex: index } : {}),
      undecided,
    };
  return index !== null
    ? { alphaMax: end, status: "hit", hitIndex: index }
    : { alphaMax: end, status: "clear" };
}
