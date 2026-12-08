import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPreparedPostureLaid } from "../IPreparedPostureLaid";

/**
 * A posture track laid.
 */
export interface ILaid {
  /** The posture with its root and joints written. */
  posture: IAutoMovieMotionHumanPosture;

  /** What its goals close from. */
  laid: IPreparedPostureLaid;
}
