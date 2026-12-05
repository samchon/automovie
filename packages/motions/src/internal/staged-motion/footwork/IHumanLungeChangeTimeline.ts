import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The hands' timeline.
 */
export interface IHumanLungeChangeTimeline {
  /**
   * The hand that holds the line first.
   */
  line: AutoMovieHumanSide;

  /**
   * The other hand, the whip's first.
   */
  other: AutoMovieHumanSide;

  /**
   * Seconds since the start the change begins; none when absent.
   */
  change?: number;

  /**
   * Seconds of each transition.
   */
  transition: number;

  /**
   * The action's length.
   */
  duration: number;
}
