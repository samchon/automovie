import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** A settled quantity and the ranges and defaults it was read from. */
export interface IHumanQuantitySettled {
  /** The number, in the unit of the field that takes it. */
  value: number;

  /** What the plan reports. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
