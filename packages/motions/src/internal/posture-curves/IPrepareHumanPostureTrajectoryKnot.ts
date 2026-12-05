import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * One key posture of the trajectory.
 */
export interface IPrepareHumanPostureTrajectoryKnot {
  /**
   * Its `t` on the trajectory's clock.
   */
  time: number;

  /**
   * The posture there, solved in preparation.
   */
  posture: IAutoMovieMotionHumanPosture;
}
