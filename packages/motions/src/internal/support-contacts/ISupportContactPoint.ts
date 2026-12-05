import type {
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One current contact observation, including an unnamed floor target.
 */
export interface ISupportContactPoint {
  /**
   * The contact whose actual form supplies its local offset.
   */
  contact: IAutoMovieMotionHumanSupport.IContact;

  /**
   * The world-metre target, or null for an unnamed floor place.
   */
  at: IAutoMovieVector3 | null;
}
