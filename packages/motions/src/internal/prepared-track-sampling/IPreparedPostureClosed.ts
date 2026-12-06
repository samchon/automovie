import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/**
 * A posture's goals as they were solved, whose planted limbs are placed again
 * over what was laid since and the range clamp.
 */
export interface IPreparedPostureClosed {
  /** Its posture track's slot. */
  slot: number;

  /** Its goals, turned into the world. */
  goals: IAutoMovieMotionHumanPosture["limbs"];

  /** The planted goals. */
  plants: IAutoMovieMotionHumanPosture["limbs"];

  /** The fits just shown. */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];

  /** What its plants are continued from; the fits just shown when absent. */
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear;

  /** Whether it states neither a digit's goal nor a whole rotation. */
  bare: boolean;

  /** The weight of its track. */
  weight: number;
}
