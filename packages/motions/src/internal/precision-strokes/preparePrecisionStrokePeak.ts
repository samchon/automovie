import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import type { TrajectoryArmGoalLimb } from "../../compose/internal/TrajectoryArmGoalLimb";
import { type PrecisionStrokePoint, preparePrecisionStrokeSpeed } from "./precisionStrokePeak";

/*
 * Prepare the delivery peak of a stroke's arm: the greatest speed its hand goal
 * travels at over the stroke, read along the whole path the stroke writes for
 * it (the swing, the body's turn and the address together), so the arm's
 * trajectory is admitted against the stroke's own speed (`trajectoryArmGoal`'s
 * `pace`).
 * Parameter duration: The stroke's seconds.
 * Returns: The reader of metres per second, from the stroke's posture, which
 * writes the arm's goal, and the striking arm; zero when the stroke writes no
 * goal for the arm.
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
