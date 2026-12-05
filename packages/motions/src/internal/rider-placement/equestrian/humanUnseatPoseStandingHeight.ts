import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The root's height standing.
 * Parameter body: The body.
 * Returns: Metres above the floor.
 */
export function humanUnseatPoseStandingHeight(body: IAutoMovieMotionHumanBody): number {
  return body.measure.hipHeight;
}
