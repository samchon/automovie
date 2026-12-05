import type { IAutoMovieMotionHumanMounted } from "@automovie/interface";
import {
  prepareHumanMountedStirrupsBlend,
  type IHumanMountedStirrupsProfile,
} from "./HumanMountedStirrups";
import type { IHumanMountedBankPhase } from "./IHumanMountedBankPhase";
import { prepareHumanMountedBankBlend } from "./prepareHumanMountedBankBlend";
import { HUMAN_MOUNTED_BANK_GIVE } from "./HUMAN_MOUNTED_BANK_GIVE";

/**
 * How far up the reins toward the bit the hands take them, forearm lengths:
 * an out-of-saddle seat's shortened reins (`HumanMountedStirrups.profile`)
 * less the descent's slipped ones, each blended over the transfers.
 * Parameter figures: The figures.
 * Returns: A reader of the clock's phase, giving forearm lengths.
 */
export function prepareHumanMountedBankReins(
  figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
): (phase: IHumanMountedBankPhase) => number {
  const shortened = prepareHumanMountedStirrupsBlend(
    figures,
    (p: IHumanMountedStirrupsProfile): number => p.reins,
  );
  const slipped = prepareHumanMountedBankBlend(
    figures,
    (seat: IAutoMovieMotionHumanMounted.Seat): number =>
      seat === "descent" ? -HUMAN_MOUNTED_BANK_GIVE : 0,
  );
  return (phase: IHumanMountedBankPhase): number =>
    shortened(phase.index, phase.ratio) + slipped(phase);
}
