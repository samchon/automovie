import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPostureBones } from "../reference-frames/prepareHumanPostureBones";

/**
 * The elbow of an arm placed on a goal over a posture: where the posture's
 * resolution puts the forearm's joint with that goal.
 */
export function prepareElbow(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieHumanLimbGoal,
) => IAutoMovieVector3 {
  // Only the forearm's joint is resolved exactly
  // (`prepareHumanPostureBones`).
  const left: boolean = side === "left";
  const bone: AutoMovieHumanoidBone = left ? "leftLowerArm" : "rightLowerArm";
  const index: number = AutoMovieEngineBoneIndex[bone];
  const posed: ReturnType<typeof prepareHumanPostureBones> =
    prepareHumanPostureBones(context.body, [bone]);
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieVector3 =>
    posed({
      ...posture,
      limbs: left
        ? { ...posture.limbs, leftArm: goal }
        : { ...posture.limbs, rightArm: goal },
    })[index]!.worldPosition;
}
