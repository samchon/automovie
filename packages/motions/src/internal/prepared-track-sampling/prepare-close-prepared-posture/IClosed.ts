import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPreparedPostureClosed } from "../IPreparedPostureClosed";

/**
 * The goals closed on a posture; nothing closed where the track leaves none
 * open.
 */
export interface IClosed {
  /** The posture with the goals' joints written. */
  posture: IAutoMovieMotionHumanPosture;

  /** What the planted limbs are placed again from. */
  closed: IPreparedPostureClosed | undefined;
}
