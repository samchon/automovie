import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { prepareHumanMountedPathsWithout } from "./prepareHumanMountedPathsWithout";

/**
 * A posture without arm goals: the arms posed by their joints, so a hand's
 * hold blends from where those joints put it.
 * Parameter posture: The posture.
 * Returns: The posture without its arm goals.
 */
export function humanMountedPathsUnarmed(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  return {
    ...posture,
    limbs: prepareHumanMountedPathsWithout(["leftArm", "rightArm"])(posture.limbs),
  };
}
