import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanTrunkPoseCrouchFit } from "./IHumanTrunkPoseCrouchFit";
import { prepareHumanTrunkPoseCrouchBack } from "./prepareHumanTrunkPoseCrouchBack";

/**
 * A posture lowered by a share of a fitted crouch, its balance correction
 * weighed.
 */
export function prepareHumanTrunkPoseCrouched(
  fit: IHumanTrunkPoseCrouchFit,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  weight?: number,
) => IAutoMovieMotionHumanPosture {
  const lowered: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    back: number,
  ) => IAutoMovieMotionHumanPosture = prepareHumanTrunkPoseCrouchBack(fit);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    weight: number = 0,
  ): IAutoMovieMotionHumanPosture =>
    lowered(posture, ratio, fit.back * ratio * weight);
}
