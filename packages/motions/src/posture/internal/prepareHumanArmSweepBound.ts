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
 * frame steps by, prepared once per trajectory: conservative advancement
 * (Mirtich 1996, "Impulse-based Dynamic Simulation of Rigid Body Systems",
 * PhD thesis, UC Berkeley, ch. 3) leaves a step unread while what the sweep
 * reads there can have moved less than the clearance a step already read
 * showed, and these bounds give that movement in closed form
 * (`AutoMovieEngineMotionBound`).
 *
 * The bound on a part's casts over an interval, prepared once
 * (`AutoMovieEngineMotionBound.prepare`): per frame step, the farthest any
 * point of its solids moves between the step's two frames, carried into the
 * shape's frame at the interval's first waypoint as the casts carry them
 * (`HumanArmTrajectoryLinks.cast`), over the steps' seconds from that
 * waypoint. None where the interval has no step.
 * Parameter c: The context, whose waypoint seconds time the steps.
 * Parameter a: The arm.
 * Parameter k: The interval's first waypoint.
 * Parameter part: The part, by its index in the body's tangle model.
 * Returns: The stage of the arm's solids at each frame of the interval, from
 * `k`, in trajectory order (`HumanArmTrajectoryLinks.IStep`), and the shape, by
 * its index in the frame at `k`, giving the bound in metres over seconds from
 * `k`, or none.
 */
export function prepareHumanArmSweepBound(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  part: number,
): (
  steps: readonly IHumanArmTrajectoryLinksStep[],
  shape: number,
) => AutoMovieEngineMotionBound.IPrepared | undefined {
  // Each waypoint's seconds from the interval's first.
  const along: number[] = c.times.map((time: number): number =>
    Math.abs(time - c.times[k]!),
  );
  return (
    steps: readonly IHumanArmTrajectoryLinksStep[],
    shape: number,
  ): AutoMovieEngineMotionBound.IPrepared | undefined => {
    // The part's solids' points at each frame, carried, in solid and point order.
    const carried: IAutoMovieVector3[][] = steps.map(
      (step: IHumanArmTrajectoryLinksStep): IAutoMovieVector3[] =>
        (step.solids[part] ?? []).flatMap(
          (solid: AutoMovieEnginePhysicsGjkTypes.ISolid): IAutoMovieVector3[] =>
            solid.points.map(
              (p: IAutoMovieVector3): IAutoMovieVector3 =>
                HumanArmTrajectoryHalfStep.carry(c, a, k, step.at, shape, p)
                  .point,
            ),
        ),
    );
    const at: number[] = steps.map((step): number => along[step.at]!);
    const speeds: number[] = carried.slice(1).map((after, i): number => {
      const before: IAutoMovieVector3[] = carried[i]!;
      let most: number = 0;
      for (let m: number = 0; m < after.length; ++m)
        most = Math.max(
          most,
          AutoMovieEngineVector3.distance(before[m]!, after[m]!),
        );
      return most / (at[i + 1]! - at[i]!);
    });
    return speeds.length === 0
      ? undefined
      : AutoMovieEngineMotionBound.prepare(at, speeds);
  };
}
