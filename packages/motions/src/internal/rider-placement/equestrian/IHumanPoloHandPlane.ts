import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A swing's plane: the angle 0 direction, the direction of travel at 0, and
 * their cross.
 */
export interface IHumanPoloHandPlane {
  /**
   * The direction at angle 0, unit.
   */
  u: IAutoMovieVector3;

  /**
   * The direction of travel at angle 0, unit, square to `u`.
   */
  w: IAutoMovieVector3;

  /**
   * `u` cross `w`.
   */
  normal: IAutoMovieVector3;
}
