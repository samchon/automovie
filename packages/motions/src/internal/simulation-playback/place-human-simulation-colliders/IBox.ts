import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A world-axis box, metres.
 */
export interface IBox {
  /**
   * Least corner.
   */
  minimum: IAutoMovieVector3;

  /**
   * Greatest corner.
   */
  maximum: IAutoMovieVector3;
}
