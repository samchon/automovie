import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An infant's pose in a hold.
 */
export interface IInfantPose {
  /**
   * The seat's place, world metres.
   */
  seat: IAutoMovieVector3;

  /**
   * The unit line from the seat to the head.
   */
  line: IAutoMovieVector3;

  /**
   * The unit way the face faces.
   */
  face: IAutoMovieVector3;
}
