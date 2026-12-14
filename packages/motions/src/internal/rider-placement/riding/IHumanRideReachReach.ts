import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Each hand's progress and the trunk's.
 */
export interface IHumanRideReachReach {
  /**
   * A hand's progress to its grip.
   * Parameter side: The hand.
   * Returns: The reader of 0 at its free place to 1 holding, from seconds
   * into the ride.
   */
  ratio(side: AutoMovieHumanSide): (t: number) => number;

  /**
   * The trunk's progress to the lean that brings the grips in reach: as far
   * as the reaching hand furthest behind has come.
   * The two progress values come from the same grip sample.
   * Returns: 0 seated as entered to 1 fully leant.
   */
  lean(shares: Readonly<Record<AutoMovieHumanSide, number>>): number;
}
