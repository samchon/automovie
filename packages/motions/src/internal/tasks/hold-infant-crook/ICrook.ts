import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where the cradling arm's elbow and wrist lie, world metres.
 */
export interface ICrook {
  /**
   * The elbow, under the infant's nape.
   */
  elbow: IAutoMovieVector3;

  /**
   * The wrist of the hand under the infant's seat.
   */
  wrist: IAutoMovieVector3;
}
