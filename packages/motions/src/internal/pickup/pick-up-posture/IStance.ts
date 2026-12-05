import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IROM } from "./IROM";
import type { IStanceStep } from "./IStanceStep";

/**
 * The original lowering, borrowing observations only for the current person
 * call.
 */
export interface IStance {
  /**
   * The posture at the bottom: the entry's, or the entry lowered.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The body at a share down, entry at zero and bottom at one.
   */
  at: (ratio: number, projection?: IROM) => IAutoMovieMotionHumanPosture;

  /**
   * Carry the lowering onto a current posture of the same base.
   */
  lower: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    projection?: IROM,
  ) => IAutoMovieMotionHumanPosture;

  /**
   * The adjustment step the stance takes, if any: the stepping foot and the
   * shares of the way down at which it leaves the floor and lands.
   */
  step?: IStanceStep;
}
