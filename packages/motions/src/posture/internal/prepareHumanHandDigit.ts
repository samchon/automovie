import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * A digit's own direction under a set of finger angles: from its first joint
 * (the knuckle of a finger, the thumb's middle joint) to its last, in the
 * hand's rest frame. A shape's straight digit does not lie along the hand's
 * own axes: the forefinger leans off the knuckle line toward the thumb, and a
 * straight thumb stands about 35 degrees off it, so a request that means a
 * digit to point somewhere aims this direction, not an axis of the hand.
 * Parameter body: The body, whose rig places the digit's joints.
 * Parameter side: The hand.
 * Parameter name: The digit: the thumb or the forefinger.
 * Returns: The reader of the unit direction at the finger angles, clinical
 * degrees by bone; a bone left out stands at rest.
 */
export function prepareHumanHandDigit(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  name: DigitName,
): (
  joints: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  >,
) => IAutoMovieVector3 {
  const hand: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const [proximal, distal]: readonly [number, number] =
    side === "left"
      ? name === "Thumb"
        ? [
            AutoMovieEngineBoneIndex.leftThumbProximal,
            AutoMovieEngineBoneIndex.leftThumbDistal,
          ]
        : [
            AutoMovieEngineBoneIndex.leftIndexProximal,
            AutoMovieEngineBoneIndex.leftIndexDistal,
          ]
      : name === "Thumb"
        ? [
            AutoMovieEngineBoneIndex.rightThumbProximal,
            AutoMovieEngineBoneIndex.rightThumbDistal,
          ]
        : [
            AutoMovieEngineBoneIndex.rightIndexProximal,
            AutoMovieEngineBoneIndex.rightIndexDistal,
          ];
  const posing: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return (
    joints: Partial<
      Record<AutoMovieHumanoidBone, readonly [number, number, number]>
    >,
  ): IAutoMovieVector3 => {
    const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: (
      Object.entries(joints) as [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ][]
    ).map(
      ([bone, a]: [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ]): IAutoMovieJointPose => ({
        bone,
        flexion: a[0],
        abduction: a[1],
        twist: a[2],
      }),
    ),
  };
    const bones: IAutoMovieResolvedBones = posing(pose);
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(bones[hand]!.worldRotation),
        AutoMovieEngineVector3.subtract(
          bones[distal]!.worldPosition,
          bones[proximal]!.worldPosition,
        ),
      ),
    );
  };
}

/*
 * The alternatives of `DigitName`'s site.
 */
type DigitName = "Thumb" | "Index";
