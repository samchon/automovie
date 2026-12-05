import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A mounted arm's station toward a target in the seat frame.
 */
export interface IHumanMountedPresentationStation {
  /**
   * The trunk's turn toward the target, degrees, positive to the left
   * (`turn`).
   */
  turn: number;

  /**
   * The arm's shoulder on the turned trunk, seat-frame metres.
   */
  shoulder: IAutoMovieVector3;

  /**
   * The hand's place `reach` along the line from the shoulder to the target,
   * seat-frame metres.
   */
  grip: IAutoMovieVector3;

  /**
   * The unit line from the shoulder to the target, in the seat frame.
   */
  axis: IAutoMovieVector3;
}
