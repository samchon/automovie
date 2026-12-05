import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The bole.
 */
export interface IBole {
  /**
   * The axis at the ground, world metres.
   */
  foot: IAutoMovieVector3;

  /**
   * The radius, metres.
   */
  radius: number;
}
