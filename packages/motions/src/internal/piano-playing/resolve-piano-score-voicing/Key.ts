import type { IAutoMovieMotionHumanPianoScore, IAutoMovieAffordance } from "@automovie/interface";

/**
 * An authored note with its key validated by the score law.
 */
export interface Key {
  /**
   * The authored key assignment and timing.
   */
  score: IAutoMovieMotionHumanPianoScore.INote;
  /**
   * The upright model's button with its local frame and positive travel.
   */
  key: IAutoMovieAffordance;
}
