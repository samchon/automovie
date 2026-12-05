import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * One foot's swing between two of its stances, action seconds.
 */
export interface IWalkLocomoteSwingsSwing {
  /**
   * The swinging foot.
   */
  side: AutoMovieHumanSide;

  /**
   * Its place among that foot's footfalls.
   */
  place: number;

  /**
   * Toe-off instant in action-local seconds.
   */
  off: number;

  /**
   * Heel-strike instant in action-local seconds.
   */
  on: number;
}
