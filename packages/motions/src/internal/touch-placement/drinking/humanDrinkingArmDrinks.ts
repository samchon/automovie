import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";

import { HUMAN_DRINKING_ARM_ABDUCTION } from "../../../compose/internal/HUMAN_DRINKING_ARM_ABDUCTION";
import { HUMAN_DRINKING_ARM_FLEXION } from "../../../compose/internal/HUMAN_DRINKING_ARM_FLEXION";
import { HUMAN_TOUCH_ARM_REFERENCE_MARGIN } from "../HUMAN_TOUCH_ARM_REFERENCE_MARGIN";

/*
 * Whether a fitted arm holds the vessel as a person drinks: the shoulder
 * flexed at most `FLEXION` and abducted at most `ABDUCTION`, the forearm's
 * twist `HUMAN_TOUCH_ARM_REFERENCE_MARGIN` inside its range.
 * Parameter arm: The readings.
 * Returns: Whether it drinks.
 */
export function humanDrinkingArmDrinks(arm: IAutoMovieMotionHumanDrinkingArm.IArm): boolean {
  return (
    arm.flexion <= HUMAN_DRINKING_ARM_FLEXION &&
    arm.abduction <= HUMAN_DRINKING_ARM_ABDUCTION &&
    arm.room >= HUMAN_TOUCH_ARM_REFERENCE_MARGIN
  );
}
