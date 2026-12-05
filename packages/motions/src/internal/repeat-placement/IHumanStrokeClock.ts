import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * A stroke's clock over its window, prepared once.
 */
export interface IHumanStrokeClock {
  /** Each cycle's start, then the window's end: count + 1 seconds. */
  bounds: readonly number[];

  /** Each cycle's amplitude, a share of the nominal stroke in (0, 1]. */
  amplitudes: readonly number[];

  /** The draws read, for the part's report. */
  variations: IAutoMovieMotionHumanVariation.IUse[];
}
