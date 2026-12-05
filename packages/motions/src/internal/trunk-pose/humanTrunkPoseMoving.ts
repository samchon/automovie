import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/**
 * A base the hinge moves: without the windows in which the base declares
 * itself still (`still`, `legsStill`) whenever a hinge is asked. Inside a
 * legs-still window the display fits the legs once and keeps their joints
 * relative to the pelvis, on the premise that the root and the trunk do not
 * move; a hinge pitches the root, so a kept window would swing the planted
 * knees and feet with the pelvis instead of holding them.
 * Parameter base: The law's base plan.
 * Parameter degrees: The deepest hinge the law asks, degrees.
 * Returns: The base, its still windows dropped when the hinge is positive.
 */
export function humanTrunkPoseMoving(
  base: IAutoMovieMotionHumanActionPlan,
  degrees: number,
): IAutoMovieMotionHumanActionPlan {
  if (degrees <= 0) return base;
  const { still: _still, legsStill: _legsStill, ...hinged } = base;
  return hinged;
}
