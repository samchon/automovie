import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One key of the root on the ground.
 */
export interface IRootKey {
  /**
   * Seconds from the first foot's leaving.
   */
  time: number;

  /**
   * The floor point, world metres.
   */
  place: IAutoMovieVector3;

  /**
   * The heading, degrees about +Y.
   */
  yaw: number;
}
