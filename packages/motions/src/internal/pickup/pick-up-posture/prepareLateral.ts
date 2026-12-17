import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBendLowerLateralTilt } from "../../bend-lowering/prepareBendLowerLateralTilt";
import { prepareHumanFrameLocal } from "../../reference-frames/prepareHumanFrameLocal";

/**
 * The frontal inclination a standing lowering takes toward a grip. A grip
 * level with or behind the reaching shoulder's frontal plane is one a forward
 * inclination only carries the shoulder away from, so the trunk is directed
 * toward it sideways, as the bend law aligns it with a unilateral contact
 * (`bendLowerLateralTilt`); a grip ahead keeps the sagittal trajectory.
 * Parameter context: The action's context; its entry is the standing body.
 * Parameter side: The reaching arm.
 * Returns: The reader of degrees toward the grip's side, 0 for a grip ahead,
 * at the grip, world metres.
 */
export function prepareLateral(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
): (grip: IAutoMovieVector3) => number {
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const local: ReturnType<typeof prepareHumanFrameLocal> =
    prepareHumanFrameLocal({ origin: entry.root, yaw: entry.yaw });
  const frontal: number =
    context.body.rest[
      side === "left"
        ? AutoMovieCoreBoneIndex.leftUpperArm
        : AutoMovieCoreBoneIndex.rightUpperArm
    ]!.z;
  const tilt: ReturnType<typeof prepareBendLowerLateralTilt> =
    prepareBendLowerLateralTilt(context.body, side);
  return (grip: IAutoMovieVector3): number =>
    local(grip).z <= frontal ? tilt(entry, grip) : 0;
}
