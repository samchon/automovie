import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * The planted ankles' midpoint on a posture, world metres: each leg's goal,
 * which places its ankle, or the entry's plant for a leg the posture leaves
 * to the base.
 */
export function prepareHumanTrunkAnkleMidpoint(
  context: IAutoMovieMotionHumanActionContext,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const left: IAutoMovieVector3 = context.entry.feet.left.ankle;
  const right: IAutoMovieVector3 = context.entry.feet.right.ankle;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        posture.limbs.leftLeg?.point ?? left,
        posture.limbs.rightLeg?.point ?? right,
      ),
      0.5,
    );
}
