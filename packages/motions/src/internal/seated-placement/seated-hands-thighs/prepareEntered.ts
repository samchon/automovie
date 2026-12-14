import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFrame as humanHandPrepareFrame } from "../../hand-placement/human-hand/prepareFrame";

/**
 * How far a palm lying on its thigh lies slid along it from the thigh's
 * front region, metres: its palm's place along the thigh, as a rest a
 * previous action laid reads to the action that bears on it.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: From the resolved bones, the hand and the leg among them, the
 * slide; zero or less at the region or behind it.
 */
export function prepareEntered(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => number {
  const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"]["thighFrontLeft"] =
    side === "left"
      ? body.surfaces.regions.thighFrontLeft
      : body.surfaces.regions.thighFrontRight;
  const thighAt: number = AutoMovieCoreBoneIndex[frame.bone];
  const lowerLeg: number =
    side === "left"
      ? AutoMovieCoreBoneIndex.leftLowerLeg
      : AutoMovieCoreBoneIndex.rightLowerLeg;
  const palm: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, side, "palm", "flat");
  return (bones: IAutoMovieResolvedBones): number => {
    const thigh: IAutoMovieResolvedBone = bones[thighAt]!;
    const region: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      thigh.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(thigh.worldRotation, frame.point),
    );
    const toward: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(
        bones[lowerLeg]!.worldPosition,
        thigh.worldPosition,
      ),
    );
    return AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(palm(bones).point, region),
      toward,
    );
  };
}
