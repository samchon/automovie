import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * One stroke.
 */
export interface IHumanMountedWhipStroke {
  /**
   * The striking hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The stroke's contact, local seconds.
   */
  time: number;
}
