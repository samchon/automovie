import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

import { encodeHumanArm } from "./encodeHumanArm";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";

/*
 * A trajectory's arms at a context's waypoints as coordinates, its first and
 * returned last waypoint the context's rest and back.
 * Parameter c: The context.
 * Parameter trajectory: Each arm's laid trajectory.
 * Returns: Each arm's coordinates at each waypoint.
 */
export function traceHumanArmWaypoints(
  c: HumanArmTrajectoryModel.IContext,
  trajectory: readonly IAutoMovieMotionHumanArmTrajectory.Trajectory[],
): number[][][] {
  return trajectory.map(
    (
      reader: IAutoMovieMotionHumanArmTrajectory.Trajectory,
      a: number,
    ): number[][] =>
      c.times.map((t: number, k: number): number[] =>
        k === 0
          ? [...c.rest[a]!]
          : k === c.n - 1 && !c.open
            ? [...c.back[a]!]
            : HumanArmTrajectoryModel.ranged(
                c,
                a,
                encodeHumanArm(c.setups[a]!, reader(t)),
              ),
      ),
  );
}
