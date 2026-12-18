import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreDefaultHumanoidRom,
} from "@automovie/core";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { settleFrameTargetNumber } from "./settleFrameTargetNumber";

/**
 * Settle a turn in degrees.
 *
 * A share of a joint's range turns the frame the way the joint turns outward:
 * to the left on the left side and to the right on the right side.
 */
export function settleFrameTargetAngle(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  angle: IAutoMovieMotionFrameTargetProportional.Angle,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (
    typeof angle === "number" ||
    !("type" in angle) ||
    angle.type !== "jointTwist"
  )
    return settleFrameTargetNumber(context, axis, angle);
  const constraint: IAutoMovieJointConstraint | undefined =
    context.body.bones[AutoMovieCoreBoneIndex[angle.joint]]?.constraint ??
    AutoMovieCoreDefaultHumanoidRom[angle.joint];
  if (constraint?.twist === null || constraint?.twist === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${axis}.joint`,
      value: angle.joint,
      performer: context.subject,
      reason: `the joint ${angle.joint} has no range of twist`,
      fix: "name a joint that turns about its own length",
    });
  const outward: number =
    (angle.joint.startsWith("right") ? -1 : 1) * constraint.twist.max;
  const share: ReturnType<typeof settleFrameTargetNumber> =
    settleFrameTargetNumber(context, `${axis}.share`, angle.share);
  return share.success ? { ...share, value: share.value * outward } : share;
}
