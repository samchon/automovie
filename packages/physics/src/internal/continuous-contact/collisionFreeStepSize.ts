import type { IAutoMovieCompilerUndecided } from "@automovie/interface";

import type { CollisionFreeCandidateOutcome } from "./CollisionFreeCandidateOutcome";
import type { ICollisionFreeStepSizeResult } from "./ICollisionFreeStepSizeResult";

/**
 * Compute the largest certified collision-free step fraction `alphaMax in [0, 1]`
 * across a list of candidate pairs by monotonically shrinking `tmax` to the
 * earliest TOI found so far so later pairs short-circuit past `earliestToi`.
 *
 * Adapted from `ipc-sim/ipc-toolkit@e1b30134a6`
 * `src/ipc/candidates/candidates.cpp:416-462` (MIT License).
 *
 * @reference [IPC Toolkit](https://github.com/ipc-sim/ipc-toolkit): the step shortened
 * pair by pair
 */
export function collisionFreeStepSize(
  count: number,
  evaluate: (index: number, tmax: number) => CollisionFreeCandidateOutcome,
  initialMax: number = 1,
): ICollisionFreeStepSizeResult {
  let earliestToi: number = initialMax > 0
    ? initialMax < 1
      ? initialMax
      : 1
    : 0;
  if (count <= 0 || earliestToi === 0) {
    return { alphaMax: earliestToi, status: "clear" };
  }

  let hitIndex: number | undefined;
  let undecided: IAutoMovieCompilerUndecided | undefined;

  for (let i: number = 0; i < count; ++i) {
    const outcome: CollisionFreeCandidateOutcome = evaluate(i, earliestToi);
    if (outcome.status === "hit") {
      const clamped: number = outcome.toi < 0
        ? 0
        : outcome.toi > earliestToi
          ? earliestToi
          : outcome.toi;
      if (clamped < earliestToi || hitIndex === undefined) {
        earliestToi = clamped;
        hitIndex = i;
      }
      if (earliestToi === 0) {
        return { alphaMax: 0, status: "hit", hitIndex };
      }
    } else if (outcome.status === "undecided" && undecided === undefined) {
      undecided = outcome.verdict;
    }
  }

  if (undecided !== undefined) {
    return {
      alphaMax: earliestToi,
      status: "undecided",
      ...(hitIndex !== undefined ? { hitIndex } : {}),
      undecided,
    };
  }
  if (hitIndex !== undefined) {
    return { alphaMax: earliestToi, status: "hit", hitIndex };
  }
  return { alphaMax: earliestToi, status: "clear" };
}
