import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A foot's turn in the knee's plane (`pitch`).
 */
export interface IHumanMountPushPitch {
  /**
   * The knee's hinge, the axis of the turn.
   */
  axis: IAutoMovieVector3;

  /**
   * The turn about `axis`, degrees.
   */
  degrees: number;

  /**
   * The same turn signed so that positive pitches the toes down, degrees.
   */
  down: number;
}
