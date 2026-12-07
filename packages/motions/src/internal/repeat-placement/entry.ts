import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";

/**
 * The hand's goal on the entry pose: its end joint, turn and middle joint.
 */
export function entry(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): HumanReachTrajectoryRead {
  const left: boolean = side === "left";
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    context.entry.pose,
  );
  const hand: IAutoMovieResolvedBone =
    bones[
      left
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand
    ]!;
  const goal: IAutoMovieHumanLimbGoal = {
    point: hand.worldPosition,
    rotation: hand.worldRotation,
    bend: bones[
      left
        ? AutoMovieEngineBoneIndex.leftLowerArm
        : AutoMovieEngineBoneIndex.rightLowerArm
    ]!.worldPosition,
  };
  return () => goal;
}
