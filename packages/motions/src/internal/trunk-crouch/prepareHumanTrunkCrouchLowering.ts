import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import type { IHumanTrunkPoseCrouchFit } from "../trunk-pose/IHumanTrunkPoseCrouchFit";
import { prepareHumanTrunkPoseCrouched } from "../trunk-pose/prepareHumanTrunkPoseCrouched";

/**
 * A crouch by a depth: a posture lowered to its weight at a second.
 */
export function prepareHumanTrunkCrouchLowering(
  influence: IAutoMovieMotionInfluence,
  fit: IHumanTrunkPoseCrouchFit,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const crouched: ReturnType<typeof prepareHumanTrunkPoseCrouched> =
    prepareHumanTrunkPoseCrouched(fit);
  const weight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => crouched(posture, weight(t));
}
