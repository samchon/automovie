import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A span of a motion over which frames' travel is bounded, between the
 * posture's second and any other.
 */
export interface IHumanTravelSpan {
  /** The posture at a second of the span, its joints all written. */
  posture: IAutoMovieMotionHumanPosture;

  /** The span's first second. */
  start: number;

  /** The span's last second. */
  end: number;
}
