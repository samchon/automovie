import type {
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { TrajectoryHumanElbowPathLimb } from "./TrajectoryHumanElbowPathLimb";

/**
 * What the change of elbow path is planned from.
 */
export interface ITrajectoryHumanElbowPathProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The arm.
   */
  limb: TrajectoryHumanElbowPathLimb;

  /**
   * The stretch's waypoints, seconds since the plan's start, ascending: the
   * trajectory's knots from the stretch's start to its end.
   */
  times: readonly number[];

  /**
   * The plan's instants, seconds; a waypoint among them is a knot the hand
   * meets its goal at exactly.
   */
  instants: readonly number[];

  /**
   * The plan's posture, with the arm's goal, at a second since its start.
   */
  posture(t: number): IAutoMovieMotionHumanPosture;

  /**
   * The arm at the stretch's start, as the trajectory placed it.
   */
  rest: IAutoMovieMotionHumanArmAngles.IAngles;

  /**
   * The trajectory's seed of the arm at the stretch's start, which the planned
   * hold continues; the hold's own fit when absent.
   */
  hold?: IAutoMovieSwivelSeed;
}
