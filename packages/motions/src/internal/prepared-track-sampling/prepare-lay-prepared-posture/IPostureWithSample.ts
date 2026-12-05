import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPreparedPostureLaid } from "../IPreparedPostureLaid";

/** A posture written by an opened track, carrying the sample it was laid from. */
export interface IPostureWithSample extends IAutoMovieMotionHumanPosture {
  /** The track's read, assembly and weight at this second; none from other tracks. */
  laid?: IPreparedPostureLaid;
}
