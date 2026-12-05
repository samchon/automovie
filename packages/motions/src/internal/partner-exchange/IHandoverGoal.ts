import type { IAutoMovieResolveMutualGoal } from "@automovie/interface";

/**
 * The mutual goal's inputs of a handover: the height the receiving grip lands
 * at and both acting arms.
 */
export interface IHandoverGoal {
  /**
   * The receiving grip's height, world metres.
   */
  height: number;

  /**
   * The giver's acting arm.
   */
  a: IAutoMovieResolveMutualGoal.ISide;

  /**
   * The receiver's acting arm.
   */
  b: IAutoMovieResolveMutualGoal.ISide;
}
