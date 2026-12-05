import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The two tools' turns about the surface's normal.
 */
export interface IWritingSplay {
  /**
   * The stroking tool's turn.
   */
  stroke: IAutoMovieQuaternion;

  /**
   * The steadying tool's turn.
   */
  steady: IAutoMovieQuaternion;
}
