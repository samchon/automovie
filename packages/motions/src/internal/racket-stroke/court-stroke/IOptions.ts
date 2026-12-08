import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Optional elected working point and held racket for a stroke.
 */
export interface IOptions {
  /**
   * Centre of the intended hand contact or racket face, world metres.
   */
  readonly contact?: IAutoMovieVector3;
  /**
   * Subject held in the hitting hand from a previous pickup.
   */
  readonly implement?: string;
}
