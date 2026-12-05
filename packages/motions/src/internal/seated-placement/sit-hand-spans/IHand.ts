import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

/**
 * One hand's span and its progress along it.
 */
export interface IHand {
  /**
   * When the hand leaves its hanging rest and when it rests.
   */
  span: IAutoMovieMotionHumanArmPlanned.ISpan;

  /**
   * How far the hand is from hanging to resting, at a time.
   */
  progress: (t: number) => number;
}
