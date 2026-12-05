import type { AutoMovieHumanSide } from "@automovie/interface";

/** The first foot and any turn completed before forward travel. */
export interface IWalkStepsOpening {
  /**
   * The foot that takes the first step.
   */
  lead: AutoMovieHumanSide;

  /**
   * Number of opening steps taken before forward travel.
   */
  turning: number;

  /**
   * When the opening turn ends, on the stepping clock.
   */
  end: number;
}
