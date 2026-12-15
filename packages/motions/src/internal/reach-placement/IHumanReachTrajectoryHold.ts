import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";

/**
 * A stretch of the trajectory over which one read holds, from its first second
 * to its last.
 */
export interface IHumanReachTrajectoryHold {
  start: number;
  end: number;
  read: HumanReachTrajectoryRead;

  /**
   * The progress of the move into this hold over its ratio of time;
   * minimum-jerk when absent.
   */
  progress?: (ratio: number) => number;

  /** Palm normal in hand space at a clearance key adjacent to contact. */
  approaching?: IAutoMovieVector3;
  withdrawing?: IAutoMovieVector3;
}
