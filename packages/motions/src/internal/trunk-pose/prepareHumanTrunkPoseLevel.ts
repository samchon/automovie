import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";

/**
 * The root a posture would have with its pelvis level, its hips where they
 * are.
 */
export function prepareHumanTrunkPoseLevel(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const hips: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.hips]!;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.add(
        posture.root,
        AutoMovieCoreQuaternion.rotateVector(
          humanPostureHeading(posture),
          hips,
        ),
      ),
      prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(hips),
    );
}
