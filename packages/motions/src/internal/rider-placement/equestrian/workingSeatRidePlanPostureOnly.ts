import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A normal ride has no use for the carrier frame after authoring.
 */
export function workingSeatRidePlanPostureOnly(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  return posture;
}
