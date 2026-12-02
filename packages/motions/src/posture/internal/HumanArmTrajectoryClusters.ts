import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_REACH } from "./HUMAN_ARM_TRAJECTORY_REACH";
import type { IHumanArmTrajectoryClustersCluster } from "./IHumanArmTrajectoryClustersCluster";

/*
 * The runs of a frame's body corners that share a part, each with the sphere
 * about its corners (`HumanArmTrajectoryOverlap.embedded`'s first level of its
 * bounding-volume hierarchy).
 * Parameter body: The frame's body corners (`IAutoMovieMotionHumanArmGeometry.IFrame.body`).
 * Returns: The runs in the corners' order.
 */
export function prepareHumanArmTrajectoryClusters(
  body: IAutoMovieMotionHumanArmGeometry.IFrame["body"],
): IHumanArmTrajectoryClustersCluster[] {
  const out: IHumanArmTrajectoryClustersCluster[] = [];
  for (let start: number = 0; start < body.length; ) {
    let end: number = start + 1;
    while (end < body.length && body[end]!.part === body[start]!.part) ++end;
    const scale: number = 1 / (end - start);
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let i: number = start; i < end; ++i) {
      x += body[i]!.point.x * scale;
      y += body[i]!.point.y * scale;
      z += body[i]!.point.z * scale;
    }
    const centre: IAutoMovieVector3 = { x, y, z };
    let radius: number = 0;
    for (let i: number = start; i < end; ++i)
      radius = Math.max(radius, AutoMovieEngineVector3.distance(body[i]!.point, centre));
    out.push({ start, end, centre, radius });
    start = end;
  }
  return out;
}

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
