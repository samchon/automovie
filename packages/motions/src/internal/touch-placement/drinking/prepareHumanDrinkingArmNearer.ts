import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";

import { HUMAN_DRINKING_ARM_ABDUCTION } from "../../../compose/internal/HUMAN_DRINKING_ARM_ABDUCTION";
import { HUMAN_DRINKING_ARM_FLEXION } from "../../../compose/internal/HUMAN_DRINKING_ARM_FLEXION";
import { HUMAN_TOUCH_ARM_REFERENCE_MARGIN } from "../HUMAN_TOUCH_ARM_REFERENCE_MARGIN";

/*
 * The nearer of an arm tried and the nearest so far: the one lying less past
 * what `drinks` admits: the flexion's or the abduction's excess over its
 * bound, the forearm twist's shortfall of the margin, or the excess of the
 * vessel's axis over the miss the search admits, the greatest, all in
 * degrees. The shoulder alone ranked an arm whose forearm stood at its
 * twist's end as nearest, though it was refused for that; and without the
 * vessel's axis an arm inside the whole drinking range, refused only because
 * its hand held the vessel 8.9 degrees off the asked axis, ranked with every
 * other such arm at no excess, so the refusal reported the first tried and
 * not the one nearest to drinking.
 * Parameter tilt: The most the reached axis may lie off the asked one for the
 * search to admit the arm, degrees.
 * Returns: The reader of the nearer from the nearest so far, none before the
 * first, the arm tried and where it was tried, in words.
 */
export function prepareHumanDrinkingArmNearer(
  tilt: number,
): (
  nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined,
  arm: IAutoMovieMotionHumanDrinkingArm.IArm,
  at: string,
) => IAutoMovieMotionHumanDrinkingArm.INearest {
  function past(of: IAutoMovieMotionHumanDrinkingArm.IArm): number {
    return Math.max(
      of.flexion - HUMAN_DRINKING_ARM_FLEXION,
      of.abduction - HUMAN_DRINKING_ARM_ABDUCTION,
      HUMAN_TOUCH_ARM_REFERENCE_MARGIN - of.room,
      of.tilt - tilt,
    );
  }
  return (
    nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined,
    arm: IAutoMovieMotionHumanDrinkingArm.IArm,
    at: string,
  ): IAutoMovieMotionHumanDrinkingArm.INearest =>
    nearest === undefined || past(arm) < past(nearest.arm)
      ? { arm, at }
      : nearest;
}
