import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";

/**
 * A posture tipped forward about the hips.
 * Parameter body: The body.
 * Returns: The reader of the tipped posture from a posture, the forward pitch
 * added, degrees, and how far the hips move back along the heading, metres.
 */
export function prepareHumanTrunkPoseTip(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  pitch: number,
  back: number,
) => IAutoMovieMotionHumanPosture {
  const hips: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.hips]!;
  return (
    posture: IAutoMovieMotionHumanPosture,
    pitch: number,
    back: number,
  ): IAutoMovieMotionHumanPosture => {
    const frame: IAutoMovieMotionHumanFrame = {
      origin: posture.root,
      yaw: posture.yaw,
    };
    const target: IAutoMovieVector3 = prepareHumanFramePoint(frame)({
      x: hips.x,
      y: hips.y,
      z: hips.z - back,
    });
    const tipped: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + pitch,
    };
    const offset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      humanPostureHeading(tipped),
      hips,
    );
    return { ...tipped, root: AutoMovieCoreVector3.subtract(target, offset) };
  };
}
