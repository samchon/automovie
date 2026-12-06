import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieResolvedBones, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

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
  const thighAt: number = AutoMovieEngineBoneIndex[frame.bone];
  const lowerLeg: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftLowerLeg
      : AutoMovieEngineBoneIndex.rightLowerLeg;
  const palm: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, side, "palm", "flat");
  return (bones: IAutoMovieResolvedBones): number => {
    const thigh: IAutoMovieResolvedBone = bones[thighAt]!;
    const region: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      thigh.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        thigh.worldRotation,
        frame.point,
      ),
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        bones[lowerLeg]!.worldPosition,
        thigh.worldPosition,
      ),
    );
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(palm(bones).point, region),
      toward,
    );
  };
}
