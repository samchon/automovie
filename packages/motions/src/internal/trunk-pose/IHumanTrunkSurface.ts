import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point and normal on an actual trunk surface.
 */
export interface IHumanTrunkSurface {
  /**
   * Point on the surface, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * Unit outward normal in the world frame.
   */
  normal: IAutoMovieVector3;
}
