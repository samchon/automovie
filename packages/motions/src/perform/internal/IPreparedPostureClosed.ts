import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/*
 * A posture's goals as they were solved, whose planted limbs are placed again
 * over what was laid since and the range clamp.
 */
export interface IPreparedPostureClosed {
  /* The planted goals. */
  plants: IAutoMovieMotionHumanPosture["limbs"];

  /* The fits just shown. */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];

  /* Whether it states neither a digit's goal nor a whole rotation. */
  bare: boolean;

  /* The weight of its track. */
  weight: number;
}
