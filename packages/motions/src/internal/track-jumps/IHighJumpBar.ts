import type { IAutoMovieVector3 } from "@automovie/interface";

/** The crossbar point, span axis and optional finite extent. */
export interface IHighJumpBar {
  /**
   * The bar's centre, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The bar's axis, a unit world vector along the affordance's +X.
   */
  axis: IAutoMovieVector3;

  /**
   * The bar's length along the axis, metres, when the affordance gives it.
   */
  length: number | undefined;
}
