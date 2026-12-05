import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A palm and the wall face it lies on.
 */
export interface IPotteryThrowContact {
  /**
   * The hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The wheel's face.
   */
  face: string;
}
