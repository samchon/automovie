import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanFitGoals, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { humanFitGoalsLandmark } from "./humanFitGoalsLandmark";

/*
 * Endpoint-minus-vertex rays; a zero ray does not define an included angle.
 */
export function humanFitGoalsRays(
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  target: IAutoMovieMotionHumanFitGoals.IAngle,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const vertex: IAutoMovieVector3 = humanFitGoalsLandmark(bones, target.points[1]);
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    humanFitGoalsLandmark(bones, target.points[0]),
    vertex,
  );
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    humanFitGoalsLandmark(bones, target.points[2]),
    vertex,
  );
  if (
    AutoMovieEngineVector3.length(u) <= 0 ||
    AutoMovieEngineVector3.length(v) <= 0
  )
    throw new Error("An included angle needs two nonzero rays");
  return [u, v];
}
