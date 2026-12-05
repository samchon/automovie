import type { IAutoMovieMotionHumanPianoScore, IAutoMovieVector3, AutoMovieHumanDigit } from "@automovie/interface";

/**
 * One independently moving fingertip target.
 */
export interface Note {
  /**
   * The score's key assignment and timing.
   */
  score: IAutoMovieMotionHumanPianoScore.INote;
  /**
   * The button's physical full travel in metres.
   */
  dip: number;
  /**
   * The button's outward surface normal in world coordinates.
   */
  normal: IAutoMovieVector3;
  /**
   * The button's unpressed and fully depressed contact points, in world
   * metres.
   */
  points: readonly [IAutoMovieVector3, IAutoMovieVector3];
  /**
   * The rig's pressing digit.
   */
  digit: AutoMovieHumanDigit;
}
