import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/**
 * A posture planted.
 */
export interface IPlanted {
  /** The posture. */
  posture: IAutoMovieMotionHumanPosture;

  /** The fits its planted limbs show. */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
}
