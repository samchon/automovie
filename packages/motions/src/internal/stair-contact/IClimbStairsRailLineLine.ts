import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A rail's line.
 */
export interface IClimbStairsRailLineLine {
  /**
   * The bar's centre, world metres.
   */
  center: IAutoMovieVector3;

  /**
   * The bar's unit axis.
   */
  along: IAutoMovieVector3;

  /**
   * The bar's unit up.
   */
  normal: IAutoMovieVector3;

  /**
   * How far either way along the axis a hand can hold, metres.
   */
  end: number;

  /**
   * Where on the rail a hand holds for a root: the root's horizontal place
   * read along the axis, kept within `end`.
   */
  point: (root: IAutoMovieVector3) => IAutoMovieVector3;
}
