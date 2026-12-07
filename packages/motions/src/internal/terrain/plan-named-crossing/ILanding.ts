import type { IAutoMovieMotionHumanJump } from "@automovie/interface";

/**
 * A jump's landing and the fixtures its clearance is checked against.
 */
export interface ILanding {
  /**
   * The jump's landing point and support.
   */
  params: IAutoMovieMotionHumanJump.IParams;

  /**
   * The fixtures the body must clear.
   */
  subjects: readonly string[];
}
