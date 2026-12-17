import type { IAutoMovieMotionHumanEffectorGoal } from "@automovie/interface";

/** Build the reach draw key from its effector type. */
export function humanReachVariationKey(
  goal: IAutoMovieMotionHumanEffectorGoal,
): string {
  return `reach.${goal.effector.type}`;
}
