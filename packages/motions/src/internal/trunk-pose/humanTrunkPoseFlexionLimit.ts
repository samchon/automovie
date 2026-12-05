import type { IAutoMovieJointConstraint } from "@automovie/interface";

/**
 * A joint's flexion limit in its range, degrees; 0 where the joint has no
 * flexion range (`AutoMovieMotionHumanRange.limit`, read here directly so the
 * solver imports no owner that reads it back).
 */
export function humanTrunkPoseFlexionLimit(
  range: IAutoMovieJointConstraint | undefined,
): number {
  return range?.flexion?.max ?? 0;
}
