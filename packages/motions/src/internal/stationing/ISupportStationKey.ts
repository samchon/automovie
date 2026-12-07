import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * One end of a stationary support interval: its second and its posture.
 */
export interface ISupportStationKey {
  /** The key's second on the action clock. */
  time: number;

  /** The key's posture. */
  posture: IAutoMovieMotionHumanPosture;
}
