import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanFitGoals, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { humanFitGoalsBounds } from "./humanFitGoalsBounds";
import { humanFitGoalsRays } from "./humanFitGoalsRays";

/*
 * The actual unsigned angle, radians.
 * Parameter bones: The resolved bones.
 * Parameter target: The three landmarks and valid desired angle.
 * Returns: The included angle, radians.
 * If the target is invalid or either ray has zero length.
 */
export function humanFitGoalsAngle(
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): number {
  humanFitGoalsBounds(target);
  const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] = humanFitGoalsRays(bones, target);
  return Math.atan2(
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(u, v)),
    AutoMovieEngineVector3.dot(u, v),
  );
}
