import type { IAutoMovieVector3 } from "@automovie/interface";

/** A palm position with its forward and facing directions in the world. */
export interface ISprintSetPalm {
  /**
   * The palm's centre, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The palm's outward normal, a unit world vector.
   */
  facing: IAutoMovieVector3;

  /**
   * The fingers' direction, a unit world vector.
   */
  forward: IAutoMovieVector3;
}
