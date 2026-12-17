import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { IReachMiss } from "./IReachMiss";

/**
 * Whether a prepared lowering keeps every goal within the arm: the posture it
 * displays beneath the arm is read at each goal's arrival, the goal's target
 * read again on it where its frame moves with the body (`IReachMiss.locate`),
 * and the goal must lie within its reach there, to the film's refinement.
 *
 * Parameter context: The action's context.
 * Parameter check: The reaching arm's shoulder and distance reader.
 * Parameter lowering: The prepared trunk part of the lowering.
 * Parameter misses: The goals the lowering serves.
 * Returns: Whether every goal is within reach on the lowered posture.
 */
export function reachesLowered(
  context: IAutoMovieMotionHumanActionContext,
  check: ReturnType<typeof prepareCheckHumanReach>,
  lowering: IAutoMovieMotionHumanPreparedPart,
  misses: readonly IReachMiss[],
): boolean {
  const read: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation({
      ...context,
      beneath: [...(context.beneath ?? []), lowering],
    });
  for (const miss of misses) {
    const sample: ReturnType<typeof read> = read(miss.baseTime);
    if (!sample.success) return false;
    const located: IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> =
      miss.locate === undefined
        ? { success: true, value: miss.gap.target }
        : miss.locate(sample.value);
    if (!located.success) return false;
    if (
      check(sample.value, located.value).distance >
      miss.gap.reach + AutoMovieCoreFilmTolerance.REFINEMENT
    )
      return false;
  }
  return true;
}
