import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";

import { humanTouchDrinkHolds } from "../humanTouchDrinkHolds";

/**
 * Whether an arm drinks with the vessel's axis nearer the asked one than the
 * tilt so far.
 */
export function prepareImproves(
  tilt: number,
): (arm: IAutoMovieMotionHumanDrinkingArm.IArm) => boolean {
  const most: number = tilt - AutoMovieEngineRomTolerance;
  return (arm: IAutoMovieMotionHumanDrinkingArm.IArm): boolean =>
    humanTouchDrinkHolds(arm) && arm.tilt < most;
}
