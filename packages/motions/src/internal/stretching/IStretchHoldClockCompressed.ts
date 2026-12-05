import type { IAutoMovieMotionClock } from "@automovie/interface";

/**
 * A stretch clock with its hold collapsed (`compress`).
 */
export interface IStretchHoldClockCompressed {
  /**
   * The hold's first whole grid second, between arrival and release.
   */
  start: number;

  /**
   * Its last whole grid second.
   */
  end: number;

  /**
   * The compressed second of an original one.
   */
  collapse: (t: number) => number;

  /**
   * The clock with every instant at its compressed second.
   */
  clock: IAutoMovieMotionClock;
}
