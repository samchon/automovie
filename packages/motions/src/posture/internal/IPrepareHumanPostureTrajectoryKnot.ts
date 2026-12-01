import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * One key posture of the trajectory.
 */
export interface IPrepareHumanPostureTrajectoryKnot {
  /*
   * Its second on the trajectory's clock.
   */
  seconds: number;

  /*
   * The posture there, solved in preparation.
   */
  posture: IAutoMovieMotionHumanPosture;
}
