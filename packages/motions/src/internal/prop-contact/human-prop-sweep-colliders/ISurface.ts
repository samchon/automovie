import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A surface's outward normal and velocity at its point nearest a segment.
 */
export interface ISurface {
  /**
   * The outward unit normal there, world.
   */
  normal: IAutoMovieVector3;

  /**
   * The surface point's velocity, world metres per second.
   */
  velocity: IAutoMovieVector3;
}
