import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A direction over a window, as data.
 */
export interface IAuthoredHumanTrunkDirection {
  /** Whether the target is read at every key. */
  live: boolean;

  /**
   * The azimuth of the direction on a posture at a second, degrees about +Y
   * from the posture's facing, positive toward the performer's left.
   */
  azimuth: (posture: IAutoMovieMotionHumanPosture, t: number) => number;
}
