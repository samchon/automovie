import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";

/**
 * The hip joints' axis of a posture: their midpoint and the unit direction
 * from the right joint to the left.
 */
export function prepareHumanTrunkPoseAxis(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkPoseAxis {
  const left: IAutoMovieVector3 =
    body.rest[AutoMovieCoreBoneIndex.leftUpperLeg]!;
  const right: IAutoMovieVector3 =
    body.rest[AutoMovieCoreBoneIndex.rightUpperLeg]!;
  const middle: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
    left,
    right,
  )(0.5);
  const across: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(left, right),
  );
  return (posture: IAutoMovieMotionHumanPosture): IHumanTrunkPoseAxis => {
    const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
    return {
      point: AutoMovieCoreVector3.add(
        posture.root,
        AutoMovieCoreQuaternion.rotateVector(heading, middle),
      ),
      axis: AutoMovieCoreQuaternion.rotateVector(heading, across),
    };
  };
}
