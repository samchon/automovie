import type { AutoMovieHumanSide, IAutoMovieHumanLimbGoal, IAutoMovieResolvedBones } from "@automovie/interface";

/**
 * An arm brought up to be touched.
 */
export interface IHumanTouchPresentation {
  /**
   * The arm.
   */
  side: AutoMovieHumanSide;

  /**
   * Its goal, world, on the entry posture.
   */
  goal: IAutoMovieHumanLimbGoal;

  /**
   * The body's bones with that arm at its goal.
   */
  bones: IAutoMovieResolvedBones;
}
