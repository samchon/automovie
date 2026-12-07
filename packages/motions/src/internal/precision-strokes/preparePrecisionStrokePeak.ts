import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { TrajectoryArmGoalLimb } from "../arm-targeting/TrajectoryArmGoalLimb";
import type { PrecisionStrokePoint } from "./PrecisionStrokePoint";
import { preparePrecisionStrokeSpeed } from "./preparePrecisionStrokeSpeed";

/**
 * Prepare the delivery peak of a stroke's arm.
 *
 * It is the greatest speed of the hand goal along the whole path the stroke
 * writes (swing, body turn and address together), so the arm's trajectory is
 * admitted against the stroke's own speed (`trajectoryArmGoal`'s `pace`).
 *
 * @param duration The stroke's seconds.
 * @returns The reader of metres per second, from the stroke's posture, which
 *   writes the arm's goal, and the striking arm; zero when the stroke writes
 *   no goal for the arm.
 */
export function preparePrecisionStrokePeak(
  duration: number,
): (
  posture: IAutoMovieMotionHumanActionPlan["posture"],
  limb: TrajectoryArmGoalLimb,
) => number {
  const peak: ReturnType<typeof preparePrecisionStrokeSpeed> =
    preparePrecisionStrokeSpeed(duration);
  return (
    posture: IAutoMovieMotionHumanActionPlan["posture"],
    limb: TrajectoryArmGoalLimb,
  ): number =>
    peak((t: number): readonly PrecisionStrokePoint[] => [
      posture(t).limbs[limb]?.point,
    ]);
}
