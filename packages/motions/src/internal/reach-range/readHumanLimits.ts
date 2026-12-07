import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";

import { humanRangeConstraintAxes } from "./humanRangeConstraintAxes";
import { humanRangeConstraintOf } from "./humanRangeConstraintOf";

/** Read the first constrained occurrence of each joint in the registered skeleton. */
export function readHumanLimits(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanLimits {
  const joints: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>
  > = {};
  for (const bone of context.body.skeleton.bones) {
    if (joints[bone.bone] !== undefined) continue;
    const constraint: IAutoMovieJointConstraint | null = humanRangeConstraintOf(
      bone,
    );
    if (constraint === null) continue;
    joints[bone.bone] = humanRangeConstraintAxes(constraint);
  }
  return { joints };
}
