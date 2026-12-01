import {
  AutoMovieEngineMotionBound,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HumanArmTrajectoryHalfStep } from "./HumanArmTrajectoryHalfStep";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanArmTrajectoryLinksStep } from "./IHumanArmTrajectoryLinksStep";

/*
 * The motion bound the arm's sweeps (`HumanArmTrajectorySweep.links`) certify
 * frame steps by, prepared once per trajectory: conservative advancement (Mirtich 1996,
 * "Impulse-based Dynamic Simulation of Rigid Body Systems", PhD thesis, UC
 * Berkeley, ch. 3) leaves a step unread while what the sweep reads there can
 * have moved less than the clearance a step already read showed, and these
 * bounds give that movement in closed form (`AutoMovieEngineMotionBound`).
 */
export namespace HumanArmTrajectorySweepBound {
  /*
   * The bound on a part's casts over an interval, prepared once
   * (`AutoMovieEngineMotionBound.prepare`): per frame step, the farthest any point of
   * its solids moves between the step's two frames, carried into the shape's
   * frame at the interval's first waypoint as the casts carry them
   * (`HumanArmTrajectoryLinks.cast`), over the steps' seconds from that
   * waypoint. None where the interval has no step.
   * Parameter c: The context, whose waypoint seconds time the steps.
   * Parameter a: The arm.
   * Parameter k: The interval's first waypoint.
   * Parameter part: The part, by its index in the body's tangle model.
   * Parameter steps: The arm's solids at each frame of the interval, from `k`, in
   * trajectory order (`HumanArmTrajectoryLinks.IStep`).
   * Parameter shape: The shape, by its index in the frame at `k`.
   * Returns: The bound in metres over seconds from `k`, or none.
   */
  export function solids(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    k: number,
    part: number,
    steps: readonly IHumanArmTrajectoryLinksStep[],
    shape: number,
  ): AutoMovieEngineMotionBound.IPrepared | undefined {
    // The part's solids' points at a frame, carried, in solid and point order.
    function carried(step: IHumanArmTrajectoryLinksStep): IAutoMovieVector3[] {
      return (step.solids.get(part) ?? []).flatMap(
        (solid: AutoMovieEnginePhysicsGjkTypes.ISolid): IAutoMovieVector3[] =>
          solid.points.map(
            (p: IAutoMovieVector3): IAutoMovieVector3 =>
              HumanArmTrajectoryHalfStep.carry(c, a, k, step.at, shape, p)
                .point,
          ),
      );
    }

    const along: number[] = steps.map(
      (step: IHumanArmTrajectoryLinksStep): number =>
        Math.abs(c.times[step.at]! - c.times[k]!),
    );
    let before: IAutoMovieVector3[] = carried(steps[0]!);
    const speeds: number[] = [];
    for (let i: number = 0; i + 1 < steps.length; ++i) {
      const h: number = along[i + 1]! - along[i]!;
      const after: IAutoMovieVector3[] = carried(steps[i + 1]!);
      let most: number = 0;
      for (let m: number = 0; m < after.length; ++m)
        most = Math.max(
          most,
          AutoMovieEngineVector3.distance(before[m]!, after[m]!),
        );
      speeds.push(most / h);
      before = after;
    }
    return speeds.length === 0
      ? undefined
      : AutoMovieEngineMotionBound.prepare(along, speeds);
  }
}
