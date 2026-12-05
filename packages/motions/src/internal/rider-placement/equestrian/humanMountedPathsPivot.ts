import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The point the hips swing about between two keys: the middle of the ankles
 * when both feet stay planted where they are in both keys, as on their
 * stirrups; none otherwise.
 * Parameter from: The earlier key.
 * Parameter to: The later key.
 * Returns: The pivot, or none.
 */
export function humanMountedPathsPivot(
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 | undefined {
  const ankles: IAutoMovieVector3[] = [];
  for (const side of ["left", "right"] as const) {
    const a: IAutoMovieHumanLimbGoal | undefined =
      side === "left" ? from.limbs.leftLeg : from.limbs.rightLeg;
    const b: IAutoMovieHumanLimbGoal | undefined =
      side === "left" ? to.limbs.leftLeg : to.limbs.rightLeg;
    if (
      a?.planted !== true ||
      b?.planted !== true ||
      AutoMovieEngineVector3.distance(a.point, b.point) > 1e-3
    )
      return undefined;
    ankles.push(b.point);
  }
  return AutoMovieEngineVector3.prepareLerp(ankles[0]!, ankles[1]!)(0.5);
}
