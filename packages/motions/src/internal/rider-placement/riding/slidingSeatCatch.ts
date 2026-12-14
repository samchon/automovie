import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { FORWARD } from "../../reference-frames/FORWARD";
import { UP } from "../../reference-frames/UP";
import { prepareHipJoints } from "../equestrian/prepareHipJoints";
import { hipFlexion } from "../mount-transfers/hipFlexion";
import { hipRange } from "../mount-transfers/hipRange";

/**
 * The catch of a sliding seat. Move to its front bearing before the drive.
 * The closest approach to both plates sets the required hip flexion.
 * Roll the pelvis back by the excess, keeping the trunk upright, and
 * keep that bearing as the seat moves away from the stretchers.
 */
export function slidingSeatCatch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  support: IAutoMovieMotionHumanPropReader,
  riding: IAutoMovieMotionHumanPosture,
  bearing: IAutoMovieVector3,
): { shift: IAutoMovieVector3; tilt: number } | undefined {
  const { seat, feet, placeFeet } = context.params;
  if (seat === undefined || feet === undefined || !placeFeet) return undefined;
  const state: Readonly<Record<string, number>> = support.state?.(context.offset) ?? {};
  const front: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
    support.prop.point?.(seat)?.(context.offset, state);
  if (front?.rotation === undefined) return undefined;
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    front.rotation,
    FORWARD,
  );
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    forward,
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(front.point, bearing),
      forward,
    ),
  );
  const hips: ReturnType<ReturnType<typeof prepareHipJoints>> = prepareHipJoints(context.body)(
    AutoMovieEngineVector3.add(riding.root, shift),
    humanPostureHeading(riding),
    riding.joints.hips,
  );
  let tilt: number = 0;
  for (const side of ["left", "right"] as const) {
    const id: string | undefined = feet[side];
    if (id === undefined) continue;
    const plate: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      support.prop.point?.(id)?.(context.offset, state);
    if (plate?.rotation === undefined) continue;
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      plate.point,
      AutoMovieEngineQuaternion.rotateVector(
        plate.rotation,
        prepareHumanFootOffset(context.body, side, "ball")(),
      ),
    );
    const flexion: number = hipFlexion(
      context.body,
      hips[side],
      ankle,
      AutoMovieEngineVector3.add(ankle, UP),
      riding.yaw,
      riding.pitch,
    );
    tilt = Math.max(tilt, flexion - hipRange(context.body, side));
  }
  return { shift, tilt };
}
