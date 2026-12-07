import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";

import { humanDrinkingArmDrinks } from "./humanDrinkingArmDrinks";

/**
 * The least miss of the vessel's axis, degrees, among the arms of one lean's
 * attempt that drink, with one more arm tried: the least so far, none before
 * the first that drinks.
 */
export function humanDrinkingLeanMisses(
  miss: number | undefined,
  arm: IAutoMovieMotionHumanDrinkingArm.IArm,
): number | undefined {
  return humanDrinkingArmDrinks(arm) &&
    (miss === undefined || arm.tilt < miss)
    ? arm.tilt
    : miss;
}
