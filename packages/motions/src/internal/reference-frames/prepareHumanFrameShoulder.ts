import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPostureBones } from "./prepareHumanPostureBones";

/** The shoulder joint follows the upper arm origin while its axes follow the chest. */
export function prepareHumanFrameShoulder(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const arm = side === "left" ? "leftUpperArm" : "rightUpperArm";
  const posed = prepareHumanPostureBones(context.body, [arm, "chest"]);
  const index = AutoMovieEngineBoneIndex[arm];
  return (posture) => {
    const bones = posed(posture);
    return {
      position: bones[index]!.worldPosition,
      rotation: bones[AutoMovieEngineBoneIndex.chest]!.worldRotation,
    };
  };
}
