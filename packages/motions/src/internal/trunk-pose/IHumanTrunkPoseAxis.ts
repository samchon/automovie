import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The hip joints' axis: a point on it and its unit direction, world.
 */
export interface IHumanTrunkPoseAxis {
  /**
   * The joints' midpoint, metres.
   */
  point: IAutoMovieVector3;

  /**
   * Unit direction from the right joint to the left.
   */
  axis: IAutoMovieVector3;
}
