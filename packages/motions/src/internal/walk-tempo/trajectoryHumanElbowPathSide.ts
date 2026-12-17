import type { AutoMovieHumanSide } from "@automovie/interface";

import type { TrajectoryHumanElbowPathLimb } from "./TrajectoryHumanElbowPathLimb";

/**
 * The arm's side.
 *
 * @param limb The arm.
 * @returns Its side.
 */
export function trajectoryHumanElbowPathSide(
  limb: TrajectoryHumanElbowPathLimb,
): AutoMovieHumanSide {
  return limb === "leftArm" ? "left" : "right";
}
