import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { readHumanReachEndBone as endBone } from "../reach-placement/readHumanReachEndBone";
import { readHumanReachMiddleBone as middleBone } from "../reach-placement/readHumanReachMiddleBone";

/**
 * A limb's goal as the body is entered: its end joint's place and turn, and
 * its middle joint's place as the bend.
 */
export function goalAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  limb: IAutoMovieMotionHumanReach.Limb,
  side: AutoMovieHumanSide,
): IHumanLimbKey["goal"] {
  const arm: boolean = limb === "leftArm" || limb === "rightArm";
  const left: boolean = side === "left";
  const endName: AutoMovieHumanoidBone = endBone(arm, left);
  const middle: AutoMovieHumanoidBone = middleBone(arm, left);
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, [
    endName,
    middle,
  ])(context.entry.pose);
  const end: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[endName]]!;
  return {
    point: end.worldPosition,
    rotation: end.worldRotation,
    bend: bones[AutoMovieEngineBoneIndex[middle]]!.worldPosition,
  };
}
