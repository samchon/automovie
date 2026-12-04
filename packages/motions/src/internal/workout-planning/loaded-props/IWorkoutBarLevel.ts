import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The bar's direction and the knuckles' along it.
 */
export interface IWorkoutBarLevel {
  /**
   * The bar's unit direction, level, toward the performer's other side.
   */
  across: IAutoMovieVector3;

  /**
   * The unit direction the knuckles continue: the forearm square to the bar,
   * straight down when the forearm runs along it.
   */
  forward: IAutoMovieVector3;
}
