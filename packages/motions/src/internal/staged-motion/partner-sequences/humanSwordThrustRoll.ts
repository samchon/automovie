import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/*
 * The blade's turn about the stroke's line a thrust admits, degrees: from
 * the least-strained roll either way to half a turn, resolved to the turn
 * that moves a fingertip, a hand's length out, the model's millimetre
 * (`HUMAN_ARM_TRAJECTORY_TOLERANCE`), as a free hand roll is
 * (`IAutoMovieMotionHumanPlaced.IArm.roll`).
 * Parameter body: The body, for the hand's length.
 * Returns: The axis.
 */
export function humanSwordThrustRoll(
  body: IAutoMovieMotionHumanActionContext["body"],
): IAutoMovieHumanLimbGoal.IAxis {
  return {
    from: 0,
    to: 180,
    resolution:
      (HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000 / body.measure.hand) *
      (180 / Math.PI),
    unit: "deg",
    symmetric: true,
  };
}
