import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_REACH } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import type {
  IHumanArmTrajectoryClustersCluster,
} from "../../internal/arm-trajectory/solver/IHumanArmTrajectoryClustersCluster";

/*
 * Whether any corner of a cluster can lie within the reach of a segment's
 * sphere (`HumanArmTrajectoryOverlap.embedded`'s per-corner screen), with a
 * slack far above the rounding of the distances.
 * Parameter cluster: The cluster.
 * Returns: The reader of whether a corner of the cluster can be within reach, at
 * the segment's sphere's centre, world metres, and radius, metres.
 */
export function prepareReachesHumanArmCluster(
  cluster: IHumanArmTrajectoryClustersCluster,
): (centre: IAutoMovieVector3, radius: number) => boolean {
  return (centre: IAutoMovieVector3, radius: number): boolean =>
    AutoMovieEngineVector3.distance(cluster.centre, centre) -
      cluster.radius -
      radius <
    HUMAN_ARM_TRAJECTORY_REACH + MARGIN;
}

/*
 * The slack of a cluster's screen over its corners', metres: far below the
 * pairs' reach, far above the rounding of a distance in metres.
 */
const MARGIN: number = 1e-9;
