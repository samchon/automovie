import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeHumanArm } from "./placeHumanArm";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import { readHumanArmTravelStep } from "./readHumanArmTravelStep";

/*
 * The timing readings of an arm trajectory's solve (`HumanArmTrajectory`): the
 * frame grid a span is read on where no trajectory gives its own, a laid
 * trajectory's arms as coordinates on a context's waypoints, and the factor a
 * trajectory's span must grow by to keep every speed-bounded probe within the
 * law's own pace (`HumanArmTrajectoryModel.IContext.speed`).
 *
 * The factor a trajectory's span must grow by for every speed-bounded probe to
 * move within the law's own pace: the largest ratio, over each interval and
 * probe, of the probe's speed to the pace there.
 * Parameter c: The context the coordinates are read on.
 * Parameter x: Each arm's coordinates at each waypoint.
 * Parameter placed: The matching previous frame-grid evaluation, when already
 * available.
 * Returns: The factor, at least 1.
 */
export function readHumanArmPaceSlower(
  c: Pick<
    HumanArmTrajectoryModel.IContext,
    "n" | "times" | "frames" | "setups" | "speed"
  >,
  x: readonly (readonly number[])[][],
  placed?: HumanArmTrajectoryModel.IEvaluation["placed"],
): number {
  let most: number = 1;
  x.forEach((arm: readonly (readonly number[])[], a: number): void => {
    function place(k: number): IAutoMovieMotionHumanArmGeometry.IPlaced {
      return (
        placed?.[a]?.[k] ??
        placeHumanArm(c.setups[a]!, c.frames[a]![k]!, arm[k]!, false)
      );
    }
    if (c.n < 2) return;
    let now: IAutoMovieMotionHumanArmGeometry.IPlaced = place(0);
    for (let k: number = 0; k + 1 < c.n; ++k) {
      const next: IAutoMovieMotionHumanArmGeometry.IPlaced = place(k + 1);
      const dt: number = c.times[k + 1]! - c.times[k]!;
      const limit: number = c.speed((c.times[k]! + c.times[k + 1]!) / 2) * dt;

      // The arm's own travel, against its base (`readHumanArmTravelStep`):
      // slowing the action slows nothing a carrier does.
      for (const p of HUMAN_ARM_TRAJECTORY_SPEED) {
        const d: IAutoMovieVector3 = readHumanArmTravelStep(
          c.frames[a]![k]!,
          c.frames[a]![k + 1]!,
          now.probes[p]![0],
          next.probes[p]![0],
        );
        const travel: number = AutoMovieEngineVector3.length(d);
        if (travel > 0) most = Math.max(most, travel / limit);
      }
      now = next;
    }
  });
  return most;
}
