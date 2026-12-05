import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An unforced oscillation with an analytic first half.
 */
export interface ITrajectory {
  /**
   * Time from a stationary release to the opposite extreme, seconds.
   */
  half: number;

  /**
   * The hanging point, world metres at the requested trajectory instant.
   */
  at(t: number): IAutoMovieVector3;

  /**
   * Its analytic tangent, world metres per second at the same instant.
   */
  velocity(t: number): IAutoMovieVector3;
}
