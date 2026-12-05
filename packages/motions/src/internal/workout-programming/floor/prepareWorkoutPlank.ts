import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * Find the straight body's pitch at a given shoulder height.
 *
 * Height is in metres above the floor. A pitch of 90 degrees places the body
 * level.
 */
export function prepareWorkoutPlank(
  body: IAutoMovieMotionHumanBody,
  height: number,
): number {
  const length: number =
    body.measure.shoulderHeight - body.measure.ankleHeight;
  return 90 - (Math.asin(Math.min(1, height / length)) * 180) / Math.PI;
}
