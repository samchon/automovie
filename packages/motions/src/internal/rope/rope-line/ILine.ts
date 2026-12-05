import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A rope line in world metres.
 */
export interface ILine {
  /**
   * The line's lower end, or its `-X` end when level, world metres.
   */
  low: IAutoMovieVector3;

  /**
   * The line's upper end, the anchor, or its `+X` end when level, world
   * metres.
   */
  high: IAutoMovieVector3;

  /**
   * Unit direction from low to high.
   */
  axis: IAutoMovieVector3;

  /**
   * Length, metres.
   */
  length: number;

  /**
   * The floor the rope's prop stands on, its origin's height, world metres.
   */
  floor: number;
}
