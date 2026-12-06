import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A fit's accepted correction of one knot: the nominal posture it started
 * from and the corrected posture it reached.
 */
export interface IHumanPostureCorrection {
  /** The nominal posture the fit started from, with every joint written. */
  from: IAutoMovieMotionHumanPosture;

  /** The corrected posture the fit accepted. */
  to: IAutoMovieMotionHumanPosture;
}
