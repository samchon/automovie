import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A measured world twist at the exact outgoing support boundary.
 */
export interface IHumanMountOffSupportsRate {
  /**
   * Linear velocity, world metres per second.
   */
  readonly velocity: IAutoMovieVector3;

  /**
   * Angular velocity, world radians per second.
   */
  readonly spin: IAutoMovieVector3;
}
