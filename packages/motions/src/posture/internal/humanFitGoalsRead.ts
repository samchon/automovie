import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieMotionHumanFitGoals } from "@automovie/interface";
import type { IHumanFitGoalsReading } from "./IHumanFitGoalsReading";
import { humanFitGoalsAngle } from "./humanFitGoalsAngle";
import { humanFitBalanceCentre } from "./humanFitBalanceCentre";

/*
 * Read the goals on resolved bones.
 * Parameter body: The body and its mass model.
 * Parameter bones: The displayed bones.
 * Parameter angles: The angle goals.
 * Parameter centre: The requested mass centre, if any.
 * Returns: Radians and world metres.
 * If an angle or point is invalid, or an angle has a zero ray.
 */
export function humanFitGoalsRead(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  angles: readonly IAutoMovieMotionHumanFitGoals.IAngle[],
  centre?: IAutoMovieMotionHumanFitGoals.ICentre,
): IHumanFitGoalsReading {
  return {
    angles: angles.map(
      (target: IAutoMovieMotionHumanFitGoals.IAngle): number =>
        humanFitGoalsAngle(bones, target),
    ),
    ...(centre === undefined
      ? {}
      : { centre: humanFitBalanceCentre(body, bones) }),
  };
}
