import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";

import { HUMAN_DRINKING_LEAN_STEP } from "./HUMAN_DRINKING_LEAN_STEP";
import { humanDrinkingArmDrinks } from "./humanDrinkingArmDrinks";

/**
 * Whether a fitted arm drinks (`humanDrinkingArmDrinks`) with
 * the vessel where it was asked: the reached axis within one `HUMAN_DRINKING_LEAN_STEP` of
 * the asked one, so an arm whose hand cannot reach the asked lean is not
 * admitted at it.
 */
export function humanTouchDrinkHolds(
  arm: IAutoMovieMotionHumanDrinkingArm.IArm,
): boolean {
  return humanDrinkingArmDrinks(arm) && arm.tilt <= HUMAN_DRINKING_LEAN_STEP;
}
