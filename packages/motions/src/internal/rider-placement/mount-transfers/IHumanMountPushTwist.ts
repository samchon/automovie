import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A foot's turn about its shank out of the knee's plane (`twist`).
 */
export interface IHumanMountPushTwist {
  /**
   * The turn, degrees.
   */
  degrees: number;

  /**
   * The shank's unit direction, from the ankle to the knee.
   */
  shank: IAutoMovieVector3;
}
