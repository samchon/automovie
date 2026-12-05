import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A heel strike of a plan.
 */
export interface IWalkTempoStrike {
  /**
   * Seconds of the plan.
   */
  time: number;

  /**
   * The striking foot.
   */
  side: AutoMovieHumanSide;
}
