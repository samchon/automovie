import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * A posture track laid on the posture read, whose limb goals are still open.
 */
export interface IPreparedPostureLaid {
  /* What it read at the second. */
  read: IAutoMovieMotionHumanPosture;

  /* Its assembly: every joint clamped and the goals turned with the body. */
  assembled: IAutoMovieMotionHumanPosture.IAssembled;

  /* Its weight. */
  weight: number;
}
