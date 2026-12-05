import type { IAutoMovieMotionPropLaunch } from "@automovie/interface";

/**
 * The ball's flight and the duration it sets.
 */
export interface IFlight {
  /**
   * Seconds of the action: the release and the flight's own time at least.
   */
  duration: number;

  /**
   * The props set flying.
   */
  launches: IAutoMovieMotionPropLaunch[];
}
