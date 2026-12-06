import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A footprint a foot leaves.
 */
export interface ILeaving {
  /**
   * Its heading, degrees.
   */
  leaving: number;

  /**
   * Its ankle, world metres.
   */
  from: IAutoMovieVector3;
}
