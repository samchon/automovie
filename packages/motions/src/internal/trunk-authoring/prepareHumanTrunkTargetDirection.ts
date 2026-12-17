import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunkTarget,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";

/**
 * The way from the hips to a target's origin at a second, or away from it. The
 * hips' world point on a posture is the root plus the rest hips turned by the
 * posture's heading.
 */
export function prepareHumanTrunkTargetDirection(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanTrunkTarget,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
  const frame: ReturnType<ReturnType<typeof prepareHumanFrame>>["at"] = prepareHumanFrame(
    context,
    target.target,
  )().at;
  const rest: IAutoMovieVector3 =
    context.body.rest[AutoMovieCoreBoneIndex.hips]!;
  const sign: number = target.away === true ? -1 : 1;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> => {
    const observed: ReturnType<typeof frame> = frame(t);
    if (!observed.success) return observed;
    const value: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.subtract(
        observed.value.position,
        AutoMovieCoreVector3.add(
          posture.root,
          AutoMovieCoreQuaternion.rotateVector(
            humanPostureHeading(posture),
            rest,
          ),
        ),
      ),
      sign,
    );
    return { ...observed, value };
  };
}
