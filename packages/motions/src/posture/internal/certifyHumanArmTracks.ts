import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

import { encodeHumanArm } from "./encodeHumanArm";
import { HumanArmTrajectoryKnots } from "./HumanArmTrajectoryKnots";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPlayback } from "./HumanArmTrajectoryPlayback";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HumanArmTrajectoryEvaluate } from "./HumanArmTrajectoryEvaluate";

/*
 * Read independently prepared arms as one trajectory on its original frame
 * grid.
 * Parameter context: The complete coupled context, including its pace and swept
 * pairs.
 * Parameter tracks: Each candidate arm's clinical-angle reader, in context order.
 * Returns: The coupled interpolant when it meets the full model, or undefined.
 */
export function certifyHumanArmTracks(
  context: HumanArmTrajectoryModel.IContext,
  tracks: readonly IAutoMovieMotionHumanArmTrajectory.Trajectory[],
): IAutoMovieMotionHumanArmTrajectory.Trajectory[] | undefined {
  const coordinates: number[][][] = tracks.map(
    (
      track: IAutoMovieMotionHumanArmTrajectory.Trajectory,
      arm: number,
    ): number[][] =>
      context.times.map((seconds: number, index: number): number[] =>
        index === 0
          ? [...context.rest[arm]!]
          : index === context.n - 1 && !context.open
            ? [...context.back[arm]!]
            : HumanArmTrajectoryModel.ranged(
                context,
                arm,
                encodeHumanArm(context.setups[arm]!, track(seconds)),
              ),
      ),
  );
  if (
    HumanArmTrajectoryEvaluate(context, coordinates).worst.value >
    HUMAN_ARM_TRAJECTORY_TOLERANCE
  )
    return undefined;
  const rates: HumanArmTrajectoryKnots.IRates = HumanArmTrajectoryKnots.bounded(context, coordinates);
  return tracks.map(
    (
      _: IAutoMovieMotionHumanArmTrajectory.Trajectory,
      arm: number,
    ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
      HumanArmTrajectoryPlayback(
        context.setups,
        context.times,
        coordinates,
        arm,
        rates,
      ),
  );
}
