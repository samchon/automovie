import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import type { HumanArmGeometry } from "./HumanArmGeometry";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IProblemArmsItem } from "./HumanArmTrajectoryContext";

/*
 * What the context is built from: the trajectory's problem, or a still
 * configuration of it.
 */
export interface IHumanArmTrajectoryContextProblem {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The waypoints' seconds.
   */
  times: readonly number[];

  /*
   * What every arm is read against at each waypoint.
   */
  bases: readonly HumanArmGeometry.IBase[];
  /*
   * Native body geometry for the authored hand support, when present.
   */
  material?: HumanArmTrajectoryModel.IMaterialSource;

  /*
   * The arms.
   */
  arms: readonly IProblemArmsItem[];

  /*
   * Whether the problem is a still configuration
   * (`HumanArmTrajectoryModel.IContext.still`).
   */
  still?: boolean;

  /*
   * The share of the reach made at a second, 0 at rest and 1 on the hold
   * (`HumanArmTrajectory.IProblem.share`); a grasp's closing and parting keep
   * its depth on the hold by it. Nothing is kept when absent.
   * Parameter seconds: Seconds of the problem.
   * Returns: The share, 0 to 1.
   */
  share?: (seconds: number) => number;
}
