import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A posture track laid on the posture read, whose limb goals are still open.
 */
export interface IPreparedPostureLaid {
  /** What it read at the second. */
  read: IAutoMovieMotionHumanPosture;

  /** Its assembled goals turned with the body. */
  assembled: Pick<IAutoMovieMotionHumanPosture.IAssembled, "limbs">;

  /** Its weight. */
  weight: number;
}
