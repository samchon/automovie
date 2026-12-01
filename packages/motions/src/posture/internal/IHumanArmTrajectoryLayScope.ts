import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { HumanArmTrajectory } from "./HumanArmTrajectory";

/*
 * The trajectory a transport is laid into and what it is read on.
 */
export interface IHumanArmTrajectoryLayScope {
  /*
   * The context of the trajectory's waypoints.
   */
  context: HumanArmTrajectoryModel.IContext;

  /*
   * The problem as read (in the mirror image where the first arm is left).
   */
  read: HumanArmTrajectory.IProblem;

  /*
   * The trajectory's coordinates, each arm's at each waypoint, written into.
   */
  x: number[][][];

  /*
   * The waypoints' seconds.
   */
  times: readonly number[];
}
