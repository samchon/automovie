import type { IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

/** A posture track whose laid sample is kept on the posture it writes. */
export interface IOpenTrack extends IAutoMovieMotionHumanPreparedPosture {
  /** Write the laid sample onto each posture as `laid`, for the fit that opened it. */
  keepLaid?: true;
}
