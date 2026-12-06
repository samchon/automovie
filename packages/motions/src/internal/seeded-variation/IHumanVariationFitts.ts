import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * A performer's Fitts law: the intercept and slope read at the skill, and the
 * time of a movement of a distance to a goal of a width.
 */
export interface IHumanVariationFitts {
  /**
   * The time of a movement to a goal of a width by its distance, seconds.
   */
  prepareDuration: (width: number) => (distance: number) => number;

  /**
   * The two ranges read.
   */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
