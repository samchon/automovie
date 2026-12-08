import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanPostureBones } from "../reference-frames/prepareHumanPostureBones";

/** Resolve the held arm goal, or derive it from the posed wrist and elbow. */
export function prepareHeld(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
  const left: boolean = side === "left";
  const hand: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const elbow: AutoMovieHumanoidBone = left ? "leftLowerArm" : "rightLowerArm";
  const handIndex: number = AutoMovieEngineBoneIndex[hand];
  const elbowIndex: number = AutoMovieEngineBoneIndex[elbow];
  const posed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = prepareHumanPostureBones(context.body, [
    hand,
    elbow,
  ]);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal => {
    const goal: IAutoMovieHumanLimbGoal | undefined = left
      ? posture.limbs.leftArm
      : posture.limbs.rightArm;
    if (goal !== undefined) return goal;
    const bones: IAutoMovieResolvedBones = posed(posture);
    const wrist: IAutoMovieResolvedBone = bones[handIndex]!;
    return {
      point: wrist.worldPosition,
      rotation: wrist.worldRotation,
      bend: bones[elbowIndex]!.worldPosition,
    };
  };
}
