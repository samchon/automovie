import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

import { prepareEncodeHumanArm } from "./encodeHumanArm";
import { HumanArmTrajectoryKnots } from "./HumanArmTrajectoryKnots";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { prepareHumanArmTrajectoryPlayback } from "./HumanArmTrajectoryPlayback";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareHumanArmTrajectoryEvaluate } from "./HumanArmTrajectoryEvaluate";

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
    ): number[][] => {
      const ranged: ReturnType<typeof HumanArmTrajectoryModel.prepareRanged> =
        HumanArmTrajectoryModel.prepareRanged(context, arm);
      const encode: ReturnType<typeof prepareEncodeHumanArm> =
        prepareEncodeHumanArm(context.setups[arm]!);
      return context.times.map((t: number, index: number): number[] =>
        index === 0
          ? [...context.rest[arm]!]
          : index === context.n - 1 && !context.open
            ? [...context.back[arm]!]
            : ranged(encode(track(t))),
      );
    },
  );
  if (
    prepareHumanArmTrajectoryEvaluate(context)(coordinates).worst.value >
    HUMAN_ARM_TRAJECTORY_TOLERANCE
  )
    return undefined;
  const rates: HumanArmTrajectoryKnots.IRates =
    HumanArmTrajectoryKnots.prepareBounded(context)(coordinates);
  return tracks.map(
    (
      _: IAutoMovieMotionHumanArmTrajectory.Trajectory,
      arm: number,
    ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
      prepareHumanArmTrajectoryPlayback(
        context.setups,
        context.times,
        coordinates,
        arm,
        rates,
      ),
  );
}
