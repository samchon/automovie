import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * One step of the schedule: the foot and the tread it goes to.
 */
export interface IClimbStairsPrintsStep {
  /**
   * The stepping foot.
   */
  side: AutoMovieHumanSide;

  /**
   * The tread it goes to, 1 the first.
   */
  level: number;
}
